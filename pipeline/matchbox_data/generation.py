"""Deterministic eight-card candidate batches, with exact private diagnostics."""

from fractions import Fraction
from itertools import combinations
from importlib.metadata import version
from io import BytesIO
from pathlib import Path
import platform
import random

import numpy as np

from .catalog import validate_catalog
from .common import ImportFailure, canonical_bytes, digest, file_digest, read_object, staging_directory, validate_schema, write_json
from .matching import enumerate_matchings, solve
from .metric import compute_metric

GENERATOR_VERSION = "candidate-v1"


def array_bytes(array: np.ndarray) -> bytes:
    stream = BytesIO()
    np.save(stream, array, allow_pickle=False)
    return stream.getvalue()


def random_stream(seed: int, purpose: str) -> random.Random:
    return random.Random(int(digest(canonical_bytes([seed, purpose])), 16))


def build_batch(catalog: dict, catalog_hash: str, metric: dict, weights: np.ndarray,
                raw: np.ndarray, config: dict) -> dict:
    validate_schema(config, "generator-config-v1.schema.json")
    if config["reviewCount"] > config["countPerStrategy"] * 2:
        raise ImportFailure("Review count exceeds requested candidates.")
    ids = [asset["conceptId"] for asset in catalog["assets"] if asset["eligible"]]
    ids.sort()
    if len(ids) < config["boardSize"]:
        raise ImportFailure("Insufficient eligible objects.")
    positions = {concept_id: index for index, concept_id in enumerate(catalog["embedding"]["conceptIds"])}
    neighbors = {
        concept_id: sorted((other for other in ids if other != concept_id),
                           key=lambda other: (-int(weights[positions[concept_id], positions[other]]), other))[:config["neighborhoodSize"]]
        for concept_id in ids
    }
    candidates = []
    rejections = []
    seen: set[tuple[str, ...]] = set()
    for strategy in ("uniform", "neighborhood"):
        rng = random_stream(config["seed"], f"sampling:{strategy}")
        accepted = 0
        for ordinal in range(config["countPerStrategy"] * 100):
            if accepted == config["countPerStrategy"]:
                break
            if strategy == "uniform":
                selected = rng.sample(ids, config["boardSize"])
            else:
                selected = []
                while len(selected) < config["boardSize"]:
                    # Later seed pairs share neighborhoods with earlier pairs, creating rival partners.
                    frontier = sorted({other for member in selected for other in neighbors[member]} - set(selected))
                    seed = rng.choice(frontier if frontier else [other for other in ids if other not in selected])
                    selected.append(seed)
                    partners = [other for other in neighbors[seed] if other not in selected]
                    if not partners:
                        partners = [other for other in ids if other not in selected]
                    selected.append(rng.choice(partners))
            chosen = tuple(sorted(selected))
            if chosen in seen:
                rejections.append({"strategy": strategy, "ids": list(chosen), "reason": "Duplicate object set."})
                continue
            seen.add(chosen)
            board = {(a, b): int(weights[positions[a], positions[b]]) for a, b in combinations(chosen, 2)}
            try:
                diagnostics = solve(chosen, board)
            except ImportFailure as error:
                rejections.append({"strategy": strategy, "ids": list(chosen), "reason": str(error)})
                continue
            raw_board = {(a, b): float(raw[positions[a], positions[b]]) for a, b in combinations(chosen, 2)}
            raw_results = [(sum(raw_board[pair] for pair in matching), matching) for matching in enumerate_matchings(chosen)]
            raw_best = max(total for total, _ in raw_results)
            raw_pairs = min(matching for total, matching in raw_results if total == raw_best)
            quantized_raw = sum(raw_board[tuple(pair)] for pair in diagnostics["pairs"])
            display = list(chosen)
            random_stream(config["seed"], f"display:{strategy}:{ordinal}:{chosen}").shuffle(display)
            identity = [catalog_hash, metric["metricVersion"], config, strategy, ordinal, list(chosen), display]
            candidates.append({
                "candidateId": digest(canonical_bytes(identity)), "ordinal": ordinal, "strategy": strategy,
                "ids": list(chosen), "displayOrder": display, "diagnostics": diagnostics,
                "rawAudit": {"rawOptimalTotal": raw_best, "quantizedOptimumRawTotal": quantized_raw,
                             "rawRegret": max(0.0, raw_best - quantized_raw),
                             "rawOptimumQuantizedTotal": sum(board[pair] for pair in raw_pairs)},
            })
            accepted += 1
        if accepted != config["countPerStrategy"]:
            raise ImportFailure(f"Could not generate requested nondegenerate unique {strategy} candidates.")
    # Evenly sample the observed regret range within each strategy. This is a review
    # shortlist, never a claim of human difficulty or editorial/public approval.
    selection = []
    for index, strategy in enumerate(("uniform", "neighborhood")):
        count = config["reviewCount"] // 2 + (1 if index < config["reviewCount"] % 2 else 0)
        pool = sorted((candidate for candidate in candidates if candidate["strategy"] == strategy),
                      key=lambda candidate: (Fraction(**candidate["diagnostics"]["greedyRegret"]), candidate["candidateId"]))
        for position in range(count):
            candidate = pool[position * (len(pool) - 1) // max(1, count - 1)]
            selection.append({"candidateId": candidate["candidateId"], "status": "pending",
                              "reason": f"{strategy}: stratified across observed normalized greedy regret; owner gameplay review pending."})
    batch = {
        "schemaVersion": 1, "sourceCatalogSha256": catalog_hash, "sourceCatalogId": catalog["catalogId"],
        "generatorVersion": GENERATOR_VERSION, "config": config,
        "configSha256": digest(canonical_bytes(config)), "metric": metric, "weightsSha256": digest(array_bytes(weights)),
        "tools": {"python": platform.python_version(), **{name: version(name) for name in ("numpy", "networkx", "Pillow")}},
        "candidates": candidates, "rejections": rejections, "reviewSelection": selection,
    }
    batch["batchId"] = digest(canonical_bytes(batch))
    validate_schema(batch, "candidate-batch-v1.schema.json")
    return batch


def generate(catalog_path: Path, config_path: Path, output: Path) -> dict:
    if output.exists() or output.resolve().is_relative_to(catalog_path.parent.resolve()):
        raise ImportFailure("Generation output must be a new directory outside the input catalog.")
    config = read_object(config_path)
    validate_schema(config, "generator-config-v1.schema.json")
    catalog = validate_catalog(catalog_path)
    metric, weights, raw = compute_metric(catalog, catalog_path.parent)
    batch = build_batch(catalog, file_digest(catalog_path), metric, weights, raw, config)
    output.parent.mkdir(parents=True, exist_ok=True)
    with staging_directory(output, ".matchbox-generate-") as staging:
        (staging / "weights.npy").write_bytes(array_bytes(weights))
        write_json(staging / "batch.json", batch)
        if file_digest(staging / "weights.npy") != batch["weightsSha256"]:
            raise ImportFailure("Staged weights do not match their checksum.")
    return batch


def validate_generation(directory: Path, catalog_path: Path) -> tuple[dict, dict]:
    batch = read_object(directory / "batch.json")
    validate_schema(batch, "candidate-batch-v1.schema.json")
    if any(path.is_symlink() for path in directory.rglob("*")) or {path.relative_to(directory).as_posix() for path in directory.rglob("*") if path.is_file()} != {"batch.json", "weights.npy"}:
        raise ImportFailure("Unexpected generation files or symlink.")
    catalog = validate_catalog(catalog_path)
    if batch["sourceCatalogSha256"] != file_digest(catalog_path) or batch["sourceCatalogId"] != catalog["catalogId"]:
        raise ImportFailure("Generation belongs to a different source catalog/profile.")
    metric, weights, raw = compute_metric(catalog, catalog_path.parent)
    if file_digest(directory / "weights.npy") != batch["weightsSha256"]:
        raise ImportFailure("Weight checksum mismatch.")
    expected = build_batch(catalog, file_digest(catalog_path), metric, weights, raw, batch["config"])
    if batch != expected:
        raise ImportFailure("Generation/provenance/diagnostics do not reproduce from the selected model and seed.")
    return batch, catalog


def make_puzzle(candidate: dict, batch: dict, catalog: dict, weights: np.ndarray, release_profile: str) -> dict:
    assets = {asset["conceptId"]: asset for asset in catalog["assets"] if asset["eligible"]}
    positions = {concept_id: index for index, concept_id in enumerate(catalog["embedding"]["conceptIds"])}
    puzzle = {
        "schemaVersion": 2, "revision": 1, "datasetVersion": catalog["datasetVersion"],
        "metricVersion": batch["metric"]["metricVersion"], "scoringVersion": "chance-adjusted-v1",
        "generatorVersion": GENERATOR_VERSION, "kind": "practice", "weightScale": 1000,
        "provenance": {"kind": "embedding", "rights": "approved-public" if release_profile == "public" else "owner-authorized-local",
                       "description": "Prepared candidate; provisional dot-product model, no human-vote interpretation or endorsement. Gameplay review pending.",
                       "sourceCatalogSha256": batch["sourceCatalogSha256"], "candidateId": candidate["candidateId"]},
        "cards": [{key: assets[concept_id][key] for key in ("conceptId", "label", "imagePath")} for concept_id in candidate["displayOrder"]],
        "edges": [{"pair": [a, b], "weight": int(weights[positions[a], positions[b]])} for a, b in combinations(candidate["ids"], 2)],
        "edgeTotal": candidate["diagnostics"]["edgeTotal"],
        "solution": {key: candidate["diagnostics"][key] for key in ("pairs", "optimalTotal")},
    }
    puzzle["puzzleId"] = f"puzzle-{digest(canonical_bytes(puzzle))}"
    return puzzle
