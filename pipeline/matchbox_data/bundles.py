"""Minimal static export, with an explicit public allowlist and complete validation."""

from pathlib import Path
import shutil

import numpy as np
from PIL import Image

from .common import ImportFailure, canonical_bytes, digest, file_digest, inside, read_object, staging_directory, validate_schema, write_json
from .generation import make_puzzle, validate_generation
from .puzzles import validate_puzzle
from .rights import check_rights
from .catalog import validate_catalog
from .explanations import ALGORITHM, make_explanations, validate_explanations


def export_bundle(catalog_path: Path, generation: Path, output: Path,
                  release_profile: str = "local", approval_path: Path | None = None) -> dict:
    if output.exists() or output.resolve().is_relative_to(catalog_path.parent.resolve()) or output.resolve().is_relative_to(generation.resolve()):
        raise ImportFailure("Export output must be a new directory outside its inputs.")
    batch, catalog = validate_generation(generation, catalog_path)
    check_rights(catalog["rights"], release_profile)
    if release_profile == "local" and approval_path is not None:
        raise ImportFailure("Public approval is not an input to local export.")
    approval = None
    if release_profile == "public":
        if approval_path is None:
            raise ImportFailure("Public export requires an explicit owner-approved candidate and asset allowlist.")
        approval = read_object(approval_path)
        validate_schema(approval, "public-approval-v1.schema.json")
        if approval["sourceCatalogSha256"] != batch["sourceCatalogSha256"] or approval["batchId"] != batch["batchId"]:
            raise ImportFailure("Public approval belongs to different input/model/generation.")
    selected = approval["candidateIds"] if approval else [entry["candidateId"] for entry in batch["reviewSelection"]]
    by_id = {candidate["candidateId"]: candidate for candidate in batch["candidates"]}
    if len(set(selected)) != len(selected) or set(selected) - set(by_id):
        raise ImportFailure("Unknown/duplicate selected candidate.")
    used = {concept_id for candidate_id in selected for concept_id in by_id[candidate_id]["ids"]}
    assets = [{key: asset[key] for key in ("conceptId", "label", "imagePath", "sha256", "bytes", "width", "height", "rightsId")}
              for asset in catalog["assets"] if asset["conceptId"] in used and asset["eligible"]]
    if {asset["conceptId"] for asset in assets} != used:
        raise ImportFailure("Selected board contains an ineligible/missing asset.")
    hashes = sorted({asset["sha256"] for asset in assets})
    if approval and set(approval["assetSha256s"]) != set(hashes):
        raise ImportFailure("Public asset allowlist must exactly cover selected assets.")
    weights = np.load(generation / "weights.npy", allow_pickle=False)
    puzzles = [make_puzzle(by_id[candidate_id], batch, catalog, weights, release_profile) for candidate_id in selected]
    for puzzle in puzzles:
        validate_puzzle(puzzle)
    vectors = np.load(catalog_path.parent / catalog["embedding"]["vectorsPath"], allow_pickle=False)
    explanations = [make_explanations(puzzle, catalog, vectors) for puzzle in puzzles]
    explanation_hashes = [{"puzzleId": value["puzzleId"], "sha256": digest(canonical_bytes(value))} for value in explanations]
    # Public credits deliberately omit offline evidence paths, reviewer identities,
    # raw vectors, full dimension lists, full catalog and generation diagnostics.
    credit_keys = ("rightsId", "license", "source", "attribution", "status", "allowLocalUse", "allowRedistribution", "allowDerivatives")
    provenance = {
        "schemaVersion": 2, "sourceCatalogSha256": batch["sourceCatalogSha256"], "batchId": batch["batchId"],
        "explanationAlgorithmVersion": ALGORITHM, "explanationHashes": explanation_hashes,
        "metricVersion": batch["metric"]["metricVersion"], "datasetVersion": catalog["datasetVersion"],
        "generatorVersion": batch["generatorVersion"], "config": batch["config"],
        "configSha256": batch["configSha256"], "candidateIds": selected,
        "puzzleHashes": [{"puzzleId": puzzle["puzzleId"], "sha256": digest(canonical_bytes(puzzle))} for puzzle in puzzles],
        "assetSha256s": hashes, "releaseProfile": release_profile,
        "ownerPublicReleaseApproved": catalog["rights"]["ownerPublicReleaseApproved"],
        "approvalSha256": digest(canonical_bytes(approval)) if approval else None,
        "credits": [{"artifact": name, **{key: catalog["rights"][name][key] for key in credit_keys}}
                    for name in ("images", "embedding", "mapping", "dimensionLabels", "derivedWeights")],
        "changes": ["Owner supplied wrangled CSV; prior wrangling steps not supplied. Selected profile values retained unchanged.",
                    "Dot products without normalization; signed half-away-from-zero integer quantization at scale 1000.",
                    "Top three positive raw dimension products per representative optimal pair; omitted dimensions still affect weights. Labels retained as supplied.",
                    "Images oriented/color-managed, downsized without enlargement, encoded WebP and stripped of metadata. No endorsement implied."],
        "tools": batch["tools"],
    }
    bundle_id = f"bundle-{digest(canonical_bytes(provenance))}"
    if provenance["configSha256"] != digest(canonical_bytes(provenance["config"])):
        raise ImportFailure("Generation configuration checksum mismatch.")
    index = {"schemaVersion": 3, "bundleId": bundle_id, "catalogPath": "catalog.json",
             "metricVersion": provenance["metricVersion"], "datasetVersion": provenance["datasetVersion"],
             "releaseProfile": release_profile,
             "puzzles": [{"puzzleId": puzzle["puzzleId"], "revision": 1, "kind": "practice",
                          "title": f"Candidate {index + 1} ({by_id[selected[index]]['strategy']})",
                          "explanationPath": f"explanations/{puzzle['puzzleId']}.json",
                          "explanationSha256": explanation_hashes[index]["sha256"],
                          "path": f"puzzles/{puzzle['puzzleId']}.json"} for index, puzzle in enumerate(puzzles)]}
    output.parent.mkdir(parents=True, exist_ok=True)
    with staging_directory(output, ".matchbox-export-") as staging:
        (staging / "puzzles").mkdir()
        (staging / "assets").mkdir()
        (staging / "explanations").mkdir()
        write_json(staging / "index.json", index)
        write_json(staging / "catalog.json", {"schemaVersion": 2, "bundleId": bundle_id, "assets": assets})
        write_json(staging / "provenance.json", provenance)
        if approval:
            write_json(staging / "approval.json", approval)
        for puzzle in puzzles:
            write_json(staging / f"puzzles/{puzzle['puzzleId']}.json", puzzle)
        for value in explanations:
            write_json(staging / f"explanations/{value['puzzleId']}.json", value)
        for asset in assets:
            shutil.copyfile(inside(catalog_path.parent, asset["imagePath"]), staging / asset["imagePath"])
        files = sorted(path for path in staging.rglob("*") if path.is_file())
        write_json(staging / "manifest.json", {"schemaVersion": 1, "bundleId": bundle_id,
                   "files": [{"path": path.relative_to(staging).as_posix(), "sha256": file_digest(path), "bytes": path.stat().st_size} for path in files]})
        validate_bundle(staging, release_profile, catalog_path)
    return index


def validate_bundle(root: Path, release_profile: str = "local", source_catalog: Path | None = None) -> dict:
    index = read_object(root / "index.json")
    catalog = read_object(root / "catalog.json")
    provenance = read_object(root / "provenance.json")
    manifest = read_object(root / "manifest.json")
    enriched = index.get("schemaVersion") == 3
    for value, schema in [(index, "bundle-index-v3" if enriched else "bundle-index-v2"), (catalog, "bundle-catalog-v2"),
                          (provenance, "bundle-provenance-v2" if enriched else "bundle-provenance-v1"), (manifest, "bundle-manifest-v1")]:
        validate_schema(value, f"{schema}.schema.json")
    source = validate_catalog(source_catalog) if source_catalog else None
    vectors = None
    if source_catalog:
        if file_digest(source_catalog) != provenance["sourceCatalogSha256"]:
            raise ImportFailure("Explanation source catalog mismatch.")
        vectors = np.load(source_catalog.parent / source["embedding"]["vectorsPath"], allow_pickle=False)
    bundle_id = f"bundle-{digest(canonical_bytes(provenance))}"
    if any(value["bundleId"] != bundle_id for value in (index, catalog, manifest)):
        raise ImportFailure("Bundle identity mismatch.")
    if provenance["configSha256"] != digest(canonical_bytes(provenance["config"])):
        raise ImportFailure("Bundle configuration checksum mismatch.")
    if release_profile not in ("local", "public") or index["releaseProfile"] != provenance["releaseProfile"]:
        raise ImportFailure("Unknown/inconsistent release profile.")
    public = index["releaseProfile"] == "public"
    if release_profile == "public" and not public:
        raise ImportFailure("Local bundle is not approved for public use.")
    credits = {credit["artifact"]: credit for credit in provenance["credits"]}
    if set(credits) != {"images", "embedding", "mapping", "dimensionLabels", "derivedWeights"}:
        raise ImportFailure("Missing/duplicate independent rights credits.")
    for name, credit in credits.items():
        if credit["status"] in ("unknown", "rejected") or not credit["allowLocalUse"] or not credit["allowDerivatives"]:
            raise ImportFailure(f"{name}: unapproved input/derivative.")
        if public and (credit["status"] != "approved" or not credit["allowRedistribution"]):
            raise ImportFailure(f"{name}: unapproved redistribution.")
    allowed = {"index.json", "catalog.json", "provenance.json", "manifest.json"}
    if public:
        if not provenance["ownerPublicReleaseApproved"]:
            raise ImportFailure("Owner public-release approval required.")
        approval = read_object(root / "approval.json")
        validate_schema(approval, "public-approval-v1.schema.json")
        if (digest(canonical_bytes(approval)) != provenance["approvalSha256"] or approval["batchId"] != provenance["batchId"]
                or approval["sourceCatalogSha256"] != provenance["sourceCatalogSha256"] or approval["candidateIds"] != provenance["candidateIds"]
                or set(approval["assetSha256s"]) != set(provenance["assetSha256s"])):
            raise ImportFailure("Public approval/allowlist mismatch.")
        allowed.add("approval.json")
    elif provenance["approvalSha256"] is not None:
        raise ImportFailure("Unexpected public approval in local bundle.")
    assets = {asset["conceptId"]: asset for asset in catalog["assets"]}
    if len(assets) != len(catalog["assets"]):
        raise ImportFailure("Duplicate catalog concept.")
    for asset in assets.values():
        path = inside(root, asset["imagePath"])
        if asset["imagePath"] != f"assets/{asset['sha256']}.webp" or file_digest(path) != asset["sha256"] or path.stat().st_size != asset["bytes"] or asset["rightsId"] != credits["images"]["rightsId"]:
            raise ImportFailure("Invalid asset reference/checksum/rights.")
        with Image.open(path) as image:
            image.load()
            if image.format != "WEBP" or image.size != (asset["width"], asset["height"]) or image.getexif() or image.info.get("icc_profile"):
                raise ImportFailure("Invalid prepared image dimensions/metadata.")
        allowed.add(asset["imagePath"])
    if sorted({asset["sha256"] for asset in assets.values()}) != provenance["assetSha256s"]:
        raise ImportFailure("Asset allowlist mismatch.")
    identities = set()
    used = set()
    hashes = []
    candidate_ids = []
    explanation_hashes = []
    for entry in index["puzzles"]:
        identity = (entry["puzzleId"], entry["revision"])
        if identity in identities or entry["path"] in allowed or entry["path"] != f"puzzles/{entry['puzzleId']}.json":
            raise ImportFailure("Duplicate/incorrect puzzle identity or reference.")
        identities.add(identity)
        path = inside(root, entry["path"])
        puzzle = read_object(path)
        validate_puzzle(puzzle)
        if puzzle["puzzleId"] != entry["puzzleId"] or puzzle["revision"] != entry["revision"] or puzzle["kind"] != entry["kind"]:
            raise ImportFailure("Index/puzzle identity mismatch.")
        if puzzle["metricVersion"] != index["metricVersion"] or puzzle["datasetVersion"] != index["datasetVersion"] or puzzle["generatorVersion"] != provenance["generatorVersion"]:
            raise ImportFailure("Puzzle model/dataset/generator mismatch.")
        if puzzle["provenance"]["sourceCatalogSha256"] != provenance["sourceCatalogSha256"] or puzzle["provenance"]["rights"] != ("approved-public" if public else "owner-authorized-local"):
            raise ImportFailure("Puzzle provenance mismatch.")
        for card in puzzle["cards"]:
            if card["conceptId"] not in assets or any(card[key] != assets[card["conceptId"]][key] for key in ("label", "imagePath")):
                raise ImportFailure("Puzzle references missing/inconsistent catalog asset.")
            used.add(card["conceptId"])
        hashes.append({"puzzleId": entry["puzzleId"], "sha256": file_digest(path)})
        candidate_ids.append(puzzle["provenance"]["candidateId"])
        allowed.add(entry["path"])
        if enriched:
            explanation_path = entry["explanationPath"]
            if explanation_path != f"explanations/{puzzle['puzzleId']}.json":
                raise ImportFailure("Incorrect explanation path.")
            explanation = read_object(inside(root, explanation_path))
            validate_explanations(explanation, puzzle)
            explanation_hash = file_digest(inside(root, explanation_path))
            if explanation_hash != entry["explanationSha256"]:
                raise ImportFailure("Explanation checksum mismatch.")
            if source is not None and explanation != make_explanations(puzzle, source, vectors):
                raise ImportFailure("Explanations do not reproduce from source vectors.")
            explanation_hashes.append({"puzzleId": puzzle["puzzleId"], "sha256": explanation_hash})
            allowed.add(explanation_path)
    if enriched and explanation_hashes != provenance["explanationHashes"]:
        raise ImportFailure("Explanation provenance coverage mismatch.")
    if (used != set(assets) or hashes != provenance["puzzleHashes"] or candidate_ids != provenance["candidateIds"]
            or len(set(candidate_ids)) != len(candidate_ids) or index["metricVersion"] != provenance["metricVersion"] or index["datasetVersion"] != provenance["datasetVersion"]):
        raise ImportFailure("Bundle coverage/provenance mismatch.")
    listed = set()
    for entry in manifest["files"]:
        path = inside(root, entry["path"])
        if entry["path"] in listed or file_digest(path) != entry["sha256"] or path.stat().st_size != entry["bytes"]:
            raise ImportFailure("Manifest checksum/size/reference mismatch.")
        listed.add(entry["path"])
    if listed != allowed - {"manifest.json"}:
        raise ImportFailure("Manifest is not the exact export allowlist.")
    if any(path.is_symlink() for path in root.rglob("*")) or {path.relative_to(root).as_posix() for path in root.rglob("*") if path.is_file()} != allowed:
        raise ImportFailure("Unexpected/missing bundle files or symlink; raw/private artifacts cannot be exported.")
    return index
