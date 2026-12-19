"""Small, versioned dot-product explanations; source vectors stay offline."""

import numpy as np

from .common import ImportFailure, validate_schema

ALGORITHM = "positive-dot-top3-v1"


def make_explanations(puzzle: dict, catalog: dict, vectors: np.ndarray) -> dict:
    embedding = catalog["embedding"]
    if embedding["metricConfig"] != {"operation": "dot", "normalization": "none", "quantization": {
        "version": "signed-half-away-q1000-v1", "scale": 1000, "rule": "half-away-from-zero"}}:
        raise ImportFailure("Unsupported explanation metric.")
    columns = embedding["dimensionColumns"]
    positions = {concept_id: index for index, concept_id in enumerate(embedding["conceptIds"])}
    pairs = []
    for pair in puzzle["solution"]["pairs"]:
        first, second = (vectors[positions[concept_id]] for concept_id in pair)
        with np.errstate(over="ignore", invalid="ignore"):
            products = first * second
        if not np.isfinite(products).all():
            raise ImportFailure("Nonfinite dimension contribution.")
        # Rank raw products, not individually quantized terms. Exact ties keep profile order.
        selected = sorted((k for k, value in enumerate(products) if value > 0),
                          key=lambda k: (-float(products[k]), k))[:3]
        pairs.append({"pair": pair, "dimensions": [
            {"dimensionId": k, "label": columns[k], "contribution": float(products[k]),
             "bothNegative": bool(first[k] < 0 and second[k] < 0)} for k in selected]})
    result = {"schemaVersion": 1, "algorithmVersion": ALGORITHM,
              "puzzleId": puzzle["puzzleId"], "revision": puzzle["revision"],
              "metricVersion": puzzle["metricVersion"],
              "sourceCatalogSha256": puzzle["provenance"]["sourceCatalogSha256"], "pairs": pairs}
    validate_explanations(result, puzzle)
    return result


def validate_explanations(value: dict, puzzle: dict) -> None:
    validate_schema(value, "pair-explanations-v1.schema.json")
    if (value["puzzleId"] != puzzle["puzzleId"] or value["revision"] != puzzle["revision"]
            or value["metricVersion"] != puzzle["metricVersion"]
            or value["sourceCatalogSha256"] != puzzle["provenance"]["sourceCatalogSha256"]
            or [entry["pair"] for entry in value["pairs"]] != puzzle["solution"]["pairs"]):
        raise ImportFailure("Explanation identity/optimal-pair coverage mismatch.")
    for entry in value["pairs"]:
        dimensions = entry["dimensions"]
        ids = [dimension["dimensionId"] for dimension in dimensions]
        if (len(set(ids)) != len(ids) or any(not d["label"].strip() or not np.isfinite(d["contribution"]) for d in dimensions)
                or dimensions != sorted(dimensions, key=lambda d: (-d["contribution"], d["dimensionId"]))):
            raise ImportFailure("Invalid explanation dimensions/order.")
