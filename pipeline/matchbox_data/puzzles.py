"""Validation of signed minimal prepared puzzles, independent of React."""

from .common import ImportFailure, canonical_bytes, digest, validate_schema
from .matching import check_graph, matching_total, score, solve


def validate_puzzle(puzzle: dict) -> None:
    validate_schema(puzzle, "puzzle-v2.schema.json")
    ids = [card["conceptId"] for card in puzzle["cards"]]
    edges = puzzle["edges"]
    weights = {tuple(edge["pair"]): edge["weight"] for edge in edges}
    check_graph(ids, weights)
    if len(weights) != len(edges) or [edge["pair"] for edge in edges] != [list(pair) for pair in sorted(weights)]:
        raise ImportFailure("Puzzle edges must be unique, complete and canonically ordered.")
    optimum = solve(ids, weights)
    if puzzle["solution"] != {key: optimum[key] for key in ("pairs", "optimalTotal")} or puzzle["edgeTotal"] != optimum["edgeTotal"]:
        raise ImportFailure("Puzzle solution/total does not match independent verification.")
    score(ids, weights, puzzle["solution"]["pairs"], puzzle["solution"]["optimalTotal"])
    payload = {key: value for key, value in puzzle.items() if key != "puzzleId"}
    if puzzle["puzzleId"] != f"puzzle-{digest(canonical_bytes(payload))}":
        raise ImportFailure("Puzzle content identity mismatch.")
