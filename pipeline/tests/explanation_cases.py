"""Self-authored contribution golden, independent of supplied data."""

from itertools import combinations
from pathlib import Path

import numpy as np

from matchbox_data.common import canonical_bytes, digest, write_json
from matchbox_data.explanations import make_explanations
from matchbox_data.matching import solve


def make_case():
    ids = ["a", "b", "c", "d"]
    columns = ["round", "wood", "soft", "bright", "tall"]
    vectors = np.array([[3, 2, -2, 1, 0], [3, 1, -2, -1, 0], [0, 0, 0, 0, 2], [0, 0, 0, 0, 1]], dtype=float)
    weights = {(a, b): int(np.dot(vectors[i], vectors[j]) * 1000)
               for (i, a), (j, b) in combinations(enumerate(ids), 2)}
    solution = solve(ids, weights)
    catalog = {"embedding": {"dimensionColumns": columns, "conceptIds": ids,
               "metricConfig": {"operation": "dot", "normalization": "none", "quantization": {
                   "version": "signed-half-away-q1000-v1", "scale": 1000, "rule": "half-away-from-zero"}}}}
    puzzle = {"schemaVersion": 2, "revision": 1, "datasetVersion": "self-authored-explanations-v1",
              "metricVersion": "dot-" + digest(canonical_bytes([columns, vectors.tolist()])),
              "scoringVersion": "chance-adjusted-v1", "generatorVersion": "candidate-v1", "kind": "practice", "weightScale": 1000,
              "cards": [{"conceptId": concept_id, "label": concept_id.upper(), "imagePath": "assets/" + "0" * 64 + ".webp"} for concept_id in ids],
              "edges": [{"pair": list(pair), "weight": weight} for pair, weight in weights.items()],
              "edgeTotal": solution["edgeTotal"], "solution": {key: solution[key] for key in ("pairs", "optimalTotal")},
              "provenance": {"kind": "embedding", "rights": "owner-authorized-local", "description": "Self-authored synthetic dimension example.",
                             "sourceCatalogSha256": digest(canonical_bytes(catalog)), "candidateId": "e" * 64}}
    puzzle["puzzleId"] = "puzzle-" + digest(canonical_bytes(puzzle))
    return {"catalog": catalog, "vectors": vectors.tolist(), "puzzle": puzzle, "explanations": make_explanations(puzzle, catalog, vectors)}


if __name__ == "__main__":
    write_json(Path("tests/fixtures/dimension-explanations-v1.json"), make_case())
