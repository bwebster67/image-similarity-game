"""Integer perfect matching, independently checked by exhaustive enumeration."""

from itertools import combinations
from collections.abc import Iterator, Sequence
import math

import networkx as nx

from .common import ImportFailure

Pair = tuple[str, str]
Weights = dict[Pair, int]
MAX_WEIGHT = 1_000_000_000
MAX_SAFE = 9_007_199_254_740_991


def check_graph(ids: Sequence[str], weights: Weights) -> tuple[str, ...]:
    ordered = tuple(sorted(ids))
    if len(ordered) not in (4, 6, 8, 10, 12) or len(set(ordered)) != len(ordered):
        raise ImportFailure("Solver requires 4–12 unique objects and an even board size.")
    if set(weights) != set(combinations(ordered, 2)):
        raise ImportFailure("Graph requires every canonical unordered edge exactly once.")
    if any(type(weight) is not int or abs(weight) > MAX_WEIGHT for weight in weights.values()):
        raise ImportFailure("Unsafe integer edge weight.")
    return ordered


def enumerate_matchings(ids: Sequence[str]) -> Iterator[tuple[Pair, ...]]:
    """An oracle independent of NetworkX; each matching occurs exactly once."""
    if not ids:
        yield ()
        return
    first, *rest = ids
    for index, partner in enumerate(rest):
        for tail in enumerate_matchings(rest[:index] + rest[index + 1:]):
            yield ((first, partner),) + tail


def matching_total(ids: Sequence[str], weights: Weights, pairs: Sequence[Sequence[str]]) -> int:
    if any(len(pair) != 2 or pair[0] == pair[1] for pair in pairs):
        raise ImportFailure("Invalid pair endpoints.")
    if sorted(endpoint for pair in pairs for endpoint in pair) != sorted(ids):
        raise ImportFailure("Matching must cover every known object exactly once.")
    return sum(weights[tuple(sorted(pair))] for pair in pairs)


def solve(ids: Sequence[str], weights: Weights) -> dict:
    ordered = check_graph(ids, weights)
    graph = nx.Graph()
    graph.add_nodes_from(ordered)
    graph.add_weighted_edges_from((a, b, weights[a, b]) for a, b in combinations(ordered, 2))
    found = nx.max_weight_matching(graph, maxcardinality=True, weight="weight")
    solver_total = matching_total(ordered, weights, list(found))
    enumerated = [(sum(weights[pair] for pair in pairs), pairs) for pairs in enumerate_matchings(ordered)]
    optimum = max(total for total, _ in enumerated)
    if solver_total != optimum:
        raise ImportFailure("NetworkX and exhaustive oracle disagree.")
    representative = min(pairs for total, pairs in enumerated if total == optimum)
    edge_total = sum(weights.values())
    factor = len(ordered) - 1
    denominator = factor * optimum - edge_total
    if denominator <= 0:
        raise ImportFailure("Degenerate board has no positive score denominator.")
    used: set[str] = set()
    greedy = 0
    for pair, weight in sorted(weights.items(), key=lambda item: (-item[1], item[0])):
        if not used.intersection(pair):
            used.update(pair)
            greedy += weight
    lower = [total for total, _ in enumerated if total < optimum]
    near = sum(100 * (factor * total - edge_total) >= 95 * denominator for total, _ in enumerated)
    return {
        "pairs": [list(pair) for pair in representative], "optimalTotal": optimum,
        "edgeTotal": edge_total, "greedyTotal": greedy,
        "baseline": {"numerator": edge_total, "denominator": factor},
        "denominator": denominator, "runnerUpTotal": max(lower) if lower else None,
        "optimalTieCount": sum(total == optimum for total, _ in enumerated),
        "matchingCount": len(enumerated), "nearOptimalCount": near,
        "nearOptimalFraction": {"numerator": near, "denominator": len(enumerated)},
        "minimumTotal": min(total for total, _ in enumerated),
        "greedyRegret": {"numerator": factor * (optimum - greedy), "denominator": denominator},
    }


def score(ids: Sequence[str], weights: Weights, pairs: Sequence[Sequence[str]], optimum: int) -> dict:
    check_graph(ids, weights)
    total = matching_total(ids, weights, pairs)
    factor = len(ids) - 1
    edge_total = sum(weights.values())
    numerator = factor * total - edge_total
    denominator = factor * optimum - edge_total
    if type(optimum) is not int or denominator <= 0 or total > optimum:
        raise ImportFailure("Corrupt optimum or degenerate score.")
    if any(abs(value) > MAX_SAFE for value in (total, optimum, edge_total, numerator, denominator, 1000 * max(0, numerator))):
        raise ImportFailure("Unsafe scoring arithmetic.")
    return {"total": total, "scoreTenths": 1000 * max(0, numerator) // denominator, "perfect": total == optimum}


def quantize(value: float, scale: int = 1000) -> int:
    if not math.isfinite(value) or type(scale) is not int or scale <= 0:
        raise ImportFailure("Invalid quantization input.")
    scaled = abs(value) * scale
    if not math.isfinite(scaled) or scaled > MAX_WEIGHT + 0.5:
        raise ImportFailure("Similarity exceeds fixed-point bounds.")
    result = math.floor(scaled + 0.5) * (-1 if value < 0 else 1)
    if abs(result) > MAX_WEIGHT:
        raise ImportFailure("Unsafe quantized edge weight.")
    return result
