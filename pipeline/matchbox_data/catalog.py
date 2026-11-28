"""Local catalog import/validation. No weights, solver or browser export."""

from collections import Counter
from collections.abc import Callable
from importlib.metadata import version
from pathlib import Path
import platform

import numpy as np
from PIL import Image, features

from .common import ImportFailure, canonical_bytes, digest, file_digest, inside, read_object, safe_id, staging_directory, validate_schema, write_json
from .embeddings import load_embeddings, load_profile
from .images import inventory_images, preprocess_image
from .rights import check_rights


IMPORTER_VERSION = "catalog-import-v1"


def import_catalog(*, embedding_path: Path, image_root: Path, profile_path: Path,
                   rights_path: Path, review_path: Path, output: Path,
                   progress: Callable[[int, int], None] | None = None) -> dict:
    if output.exists():
        raise ImportFailure("Output already exists; choose a new directory. Existing catalogs are immutable.")
    if output.resolve().is_relative_to(image_root.resolve()):
        raise ImportFailure("Output must not be inside the source image directory.")
    profile = load_profile(profile_path)
    rights = read_object(rights_path)
    check_rights(rights)
    review = read_object(review_path)
    validate_schema(review, "image-review-v1.schema.json")
    decisions = {entry["conceptId"]: entry for entry in review["decisions"]}
    if len(decisions) != len(review["decisions"]):
        raise ImportFailure("Duplicate image-review decision.")
    table = load_embeddings(embedding_path, profile)
    inventory = inventory_images(image_root)
    if set(table.concept_ids) != set(inventory):
        missing = sorted(set(table.concept_ids) - set(inventory))
        extra = sorted(set(inventory) - set(table.concept_ids))
        raise ImportFailure(f"Exact image/embedding join failed: {len(missing)} missing, {len(extra)} extra images; examples {missing[:5]}, {extra[:5]}.")
    if set(decisions) - set(table.concept_ids):
        raise ImportFailure("Review contains unknown concept IDs.")
    # Hash the actual concept-to-source-file join rather than relying on row offsets.
    mapping = [[concept_id, inventory[concept_id].relative_to(image_root).as_posix()] for concept_id in table.concept_ids]
    mapping_hash = digest(canonical_bytes(mapping))
    profile_hash = digest(canonical_bytes(profile))
    tools = {"python": platform.python_version(), "numpy": version("numpy"), "Pillow": version("Pillow"), "webp": features.version("webp")}
    output.parent.mkdir(parents=True, exist_ok=True)
    with staging_directory(output, ".matchbox-import-") as staging:
        (staging / "assets").mkdir()
        assets: list[dict] = []
        rejections: list[dict] = []
        sources: list[dict] = []
        for index, concept_id in enumerate(table.concept_ids, start=1):
            source = inventory[concept_id]
            source_hash = file_digest(source)
            relative = source.relative_to(image_root).as_posix()
            sources.append({"conceptId": concept_id, "path": relative, "sha256": source_hash, "bytes": source.stat().st_size})
            decision = decisions.get(concept_id)
            if decision and decision["sourceSha256"] != source_hash:
                raise ImportFailure(f"Visual review does not cover the current image bytes: {concept_id}.")
            try:
                image = preprocess_image(source, staging, profile["imageSettings"])
            except ImportFailure as error:
                rejections.append({"conceptId": concept_id, "sourceFile": relative, "sourceSha256": source_hash, "reason": str(error)})
            else:
                if image["sourceSha256"] != source_hash:
                    raise ImportFailure("Source image changed during import.")
                status = decision["status"] if decision else "unreviewed"
                assets.append({
                    "conceptId": concept_id, "label": concept_id.replace("_", " "), "sourceFile": relative,
                    **image, "rightsId": rights["images"]["rightsId"], "reviewStatus": status,
                    "reviewReason": decision["reason"] if decision else "Not visually reviewed.",
                    "eligible": status == "approved",
                })
            if progress and (index % 100 == 0 or index == len(table.concept_ids)):
                progress(index, len(table.concept_ids))
        # Exclude exact decoded/processed duplicates, even when original metadata differs.
        duplicate_counts = Counter(asset["sha256"] for asset in assets)
        duplicate_ids = []
        for asset in assets:
            if duplicate_counts[asset["sha256"]] > 1:
                asset.update(eligible=False, reviewStatus="excluded", reviewReason="Processed image duplicates another concept; requires mapping/content review.")
                duplicate_ids.append(asset["conceptId"])
        np.save(staging / "vectors.npy", table.vectors, allow_pickle=False)
        image_hash = digest(canonical_bytes(sources))
        provenance = {
            "schemaVersion": 1, "importerVersion": IMPORTER_VERSION, "tools": tools,
            "embeddingSource": {"filename": embedding_path.name, "sha256": table.source_sha256},
            "profile": profile, "profileSha256": profile_hash, "mapping": mapping,
            "mappingSha256": mapping_hash, "imageInventorySha256": image_hash,
            "imageSources": sources, "rights": rights, "review": review,
            "changes": ["CSV columns selected by explicit profile; rows sorted by stable concept ID; values stored unchanged as float64.",
                        "Images EXIF-oriented, color-managed/converted to RGB, resized without enlargement, encoded as WebP and stripped of metadata."],
        }
        write_json(staging / "provenance.json", provenance)
        identity = digest(canonical_bytes(provenance))
        catalog = {
            "schemaVersion": 1, "catalogId": f"catalog-{identity}", "datasetVersion": f"images-{image_hash}",
            "importerVersion": IMPORTER_VERSION, "releaseProfile": "local", "publicReleaseApproved": False,
            "embedding": {
                "profileId": profile["profileId"], "profileVersion": profile["profileVersion"],
                "sourceVersion": profile["sourceVersion"], "sourceSha256": table.source_sha256,
                "profileSha256": profile_hash, "mappingSha256": mapping_hash,
                "dimensions": len(table.dimension_columns), "dimensionColumns": list(table.dimension_columns),
                "conceptIds": list(table.concept_ids), "vectorsPath": "vectors.npy",
                "vectorsSha256": file_digest(staging / "vectors.npy"), "coordinatePolicy": profile["coordinatePolicy"],
                "negativeCoordinates": table.negative_coordinates, "metricConfig": profile["metricConfig"],
            },
            "provenancePath": "provenance.json", "provenanceSha256": file_digest(staging / "provenance.json"),
            "imageSettings": profile["imageSettings"], "rights": rights, "assets": assets, "rejections": rejections,
            "counts": {"concepts": len(table.concept_ids), "images": len(inventory), "decoded": len(assets),
                       "eligible": sum(asset["eligible"] for asset in assets),
                       "unreviewed": sum(asset["reviewStatus"] == "unreviewed" for asset in assets),
                       "excluded": sum(asset["reviewStatus"] == "excluded" for asset in assets) + len(rejections),
                       "duplicateConcepts": len(duplicate_ids)},
        }
        write_json(staging / "catalog.json", catalog)
        validate_catalog(staging / "catalog.json")
    return catalog


def validate_catalog(path: Path, release_profile: str = "local") -> dict:
    catalog = read_object(path)
    validate_schema(catalog, "import-catalog-v1.schema.json")
    check_rights(catalog["rights"], release_profile)
    if release_profile == "public":
        raise ImportFailure("Local import catalogs contain embeddings/private provenance and are not public export bundles.")
    root = path.parent
    provenance_path = inside(root, catalog["provenancePath"])
    if file_digest(provenance_path) != catalog["provenanceSha256"]:
        raise ImportFailure("Provenance checksum mismatch.")
    provenance = read_object(provenance_path)
    validate_schema(provenance, "import-provenance-v1.schema.json")
    if catalog["catalogId"] != f"catalog-{digest(canonical_bytes(provenance))}":
        raise ImportFailure("Catalog identity mismatch.")
    embedding = catalog["embedding"]
    profile = provenance["profile"]
    validate_schema(profile, "embedding-profile-v1.schema.json")
    if embedding["profileSha256"] != digest(canonical_bytes(profile)) or provenance["profileSha256"] != embedding["profileSha256"] or catalog["rights"] != provenance["rights"] or catalog["imageSettings"] != profile["imageSettings"]:
        raise ImportFailure("Catalog/profile/rights provenance mismatch.")
    if embedding["sourceSha256"] != profile["expectedSha256"] or embedding["sourceSha256"] != provenance["embeddingSource"]["sha256"]:
        raise ImportFailure("Embedding source identity mismatch.")
    if embedding["mappingSha256"] != digest(canonical_bytes(provenance["mapping"])):
        raise ImportFailure("Mapping checksum mismatch.")
    if catalog["datasetVersion"] != f"images-{digest(canonical_bytes(provenance['imageSources']))}":
        raise ImportFailure("Image inventory identity mismatch.")
    ids = embedding["conceptIds"]
    if ids != sorted(set(ids)) or any(safe_id(concept_id) != concept_id for concept_id in ids):
        raise ImportFailure("Embedding IDs must be unique and sorted.")
    if embedding["dimensionColumns"] != profile["dimensionColumns"] or embedding["dimensions"] != profile["dimensions"] or embedding["metricConfig"] != profile["metricConfig"] or embedding["coordinatePolicy"] != profile["coordinatePolicy"]:
        raise ImportFailure("Embedding profile declaration mismatch.")
    if embedding["profileId"] != profile["profileId"] or embedding["profileVersion"] != profile["profileVersion"] or embedding["sourceVersion"] != profile["sourceVersion"]:
        raise ImportFailure("Embedding version mismatch.")
    vector_path = inside(root, embedding["vectorsPath"])
    if file_digest(vector_path) != embedding["vectorsSha256"]:
        raise ImportFailure("Vector checksum mismatch.")
    vectors = np.load(vector_path, allow_pickle=False)
    if vectors.dtype != np.dtype("<f8") or vectors.shape != (len(ids), embedding["dimensions"]) or not np.isfinite(vectors).all() or np.any(np.all(vectors == 0, axis=1)):
        raise ImportFailure("Invalid vector matrix.")
    if int(np.count_nonzero(vectors < 0)) != embedding["negativeCoordinates"] or (embedding["coordinatePolicy"] == "nonnegative" and np.any(vectors < 0)):
        raise ImportFailure("Vector coordinate-policy mismatch.")
    known = set(ids)
    asset_ids = [asset["conceptId"] for asset in catalog["assets"]]
    rejected_ids = [entry["conceptId"] for entry in catalog["rejections"]]
    if len(set(asset_ids + rejected_ids)) != len(asset_ids) + len(rejected_ids) or set(asset_ids + rejected_ids) != known:
        raise ImportFailure("Catalog does not cover each input concept exactly once.")
    sources = {entry["conceptId"]: entry for entry in provenance["imageSources"]}
    mapping = dict(provenance["mapping"])
    if set(sources) != known or len(sources) != len(provenance["imageSources"]) or set(mapping) != known or len(provenance["mapping"]) != len(ids):
        raise ImportFailure("Source mapping coverage mismatch.")
    if provenance["mappingSha256"] != embedding["mappingSha256"] or provenance["imageInventorySha256"] != digest(canonical_bytes(provenance["imageSources"])):
        raise ImportFailure("Source manifest hash mismatch.")
    for source in sources.values():
        inside(root, source["path"])
    decisions = {entry["conceptId"]: entry for entry in provenance["review"]["decisions"]}
    validate_schema(provenance["review"], "image-review-v1.schema.json")
    if len(decisions) != len(provenance["review"]["decisions"]) or set(decisions) - known:
        raise ImportFailure("Review mapping mismatch.")
    if any(decision["sourceSha256"] != sources[concept_id]["sha256"] for concept_id, decision in decisions.items()):
        raise ImportFailure("Visual review source checksum mismatch.")
    allowed_files = {path.name, catalog["provenancePath"], embedding["vectorsPath"]}
    hashes = Counter(asset["sha256"] for asset in catalog["assets"])
    for asset in catalog["assets"]:
        source = sources[asset["conceptId"]]
        decision = decisions.get(asset["conceptId"])
        expected_status = "excluded" if hashes[asset["sha256"]] > 1 else decision["status"] if decision else "unreviewed"
        if asset["reviewStatus"] != expected_status or asset["eligible"] != (expected_status == "approved"):
            raise ImportFailure("Asset eligibility does not match its visual review.")
        expected_reason = "Processed image duplicates another concept; requires mapping/content review." if hashes[asset["sha256"]] > 1 else decision["reason"] if decision else "Not visually reviewed."
        if asset["reviewReason"] != expected_reason or asset["sourceBytes"] != source["bytes"]:
            raise ImportFailure("Asset review/source metadata mismatch.")
        if max(asset["width"], asset["height"]) > max(asset["sourceWidth"], asset["sourceHeight"]):
            raise ImportFailure("Optimized image was enlarged.")
        if asset["rightsId"] != catalog["rights"]["images"]["rightsId"] or asset["sourceSha256"] != source["sha256"] or asset["sourceFile"] != mapping[asset["conceptId"]] or asset["sourceFile"] != source["path"]:
            raise ImportFailure("Asset source/rights mismatch.")
        if asset["label"] != asset["conceptId"].replace("_", " ") or asset["imagePath"] != f"assets/{asset['sha256']}.webp":
            raise ImportFailure("Asset label/content-address mismatch.")
        asset_path = inside(root, asset["imagePath"])
        if file_digest(asset_path) != asset["sha256"] or asset_path.stat().st_size != asset["bytes"]:
            raise ImportFailure("Asset checksum or size mismatch.")
        with Image.open(asset_path) as image:
            if image.format != "WEBP" or image.size != (asset["width"], asset["height"]) or max(image.size) > catalog["imageSettings"]["maxEdge"] or image.getexif() or image.info.get("icc_profile"):
                raise ImportFailure("Invalid optimized image or retained metadata.")
            image.load()
        allowed_files.add(asset["imagePath"])
    for rejected in catalog["rejections"]:
        if rejected["sourceSha256"] != sources[rejected["conceptId"]]["sha256"] or rejected["sourceFile"] != mapping[rejected["conceptId"]]:
            raise ImportFailure("Rejected source provenance mismatch.")
    counts = catalog["counts"]
    expected_counts = {"concepts": len(ids), "images": len(ids), "decoded": len(asset_ids),
                       "eligible": sum(asset["eligible"] for asset in catalog["assets"]),
                       "unreviewed": sum(asset["reviewStatus"] == "unreviewed" for asset in catalog["assets"]),
                       "excluded": sum(asset["reviewStatus"] == "excluded" for asset in catalog["assets"]) + len(rejected_ids),
                       "duplicateConcepts": sum(hashes[asset["sha256"]] > 1 for asset in catalog["assets"])}
    if counts != expected_counts or len(ids) != profile["expectedRows"]:
        raise ImportFailure("Catalog count mismatch.")
    if any(file.is_symlink() for file in root.rglob("*")):
        raise ImportFailure("Catalog contains a symlink.")
    actual_files = {file.relative_to(root).as_posix() for file in root.rglob("*") if file.is_file()}
    if actual_files != allowed_files:
        raise ImportFailure("Unexpected or missing files in local catalog directory.")
    return catalog
