"""Independent correctness tests for integer matching and signed scores."""
from fractions import Fraction
from itertools import combinations
import math
import random

import pytest

from matchbox_data.common import ImportFailure
from matchbox_data.matching import enumerate_matchings, solve, score, quantize


def oracle(ids, weights):
    if not ids:
        return [0]
    first, *rest = ids
    return [weights[tuple(sorted((first, partner)))] + total
            for i, partner in enumerate(rest)
            for total in oracle(rest[:i] + rest[i + 1:], weights)]


@pytest.mark.parametrize('size,count', [(4,3),(6,15),(8,105),(10,945),(12,10395)])
def test_solver_matches_independent_oracle_and_exact_baseline(size, count):
    ids = [f'object-{i:02}' for i in range(size)]
    for seed in range(8):
        rng = random.Random(seed)
        weights = {pair:rng.randrange(-1000,1001) for pair in combinations(ids,2)}
        actual = solve(ids,weights)
        totals = oracle(ids,weights)
        assert len(totals) == count == len(list(enumerate_matchings(ids)))
        assert actual['optimalTotal'] == max(totals)
        assert actual['minimumTotal'] == min(totals)
        assert actual['optimalTieCount'] == totals.count(max(totals))
        assert actual['runnerUpTotal'] == max(t for t in totals if t < max(totals))
        assert Fraction(sum(totals),count) == Fraction(sum(weights.values()),size-1)
        assert score(ids,weights,actual['pairs'],actual['optimalTotal'])['scoreTenths'] == 1000


def test_greedy_trap_ties_negative_optimum_and_degenerate():
    ids = ['a','b','c','d']
    weights = dict(zip(combinations(ids,2), [95,85,10,10,80,25]))
    result = solve(ids,weights)
    assert result['greedyTotal'] == 120 and result['optimalTotal'] == 165
    assert [score(ids,weights,pairs,165)['scoreTenths'] for pairs in [[['a','b'],['c','d']], [['a','c'],['b','d']], [['a','d'],['b','c']]]] == [289,1000,0]
    tied = dict(zip(combinations(ids,2), [5,5,1,1,5,5]))
    result = solve(ids,tied)
    assert result['optimalTieCount'] == 2 and result['pairs'] == [['a','b'],['c','d']]
    assert score(ids,tied,[['a','c'],['b','d']],10)['perfect']
    negative = {pair:weight-100 for pair,weight in weights.items()}
    result = solve(ids,negative)
    assert result['optimalTotal'] == -35 and len(result['pairs']) == 2
    assert score(ids,negative,[['a','b'],['c','d']],-35)['scoreTenths'] == 289
    with pytest.raises(ImportFailure,match='Degenerate'):
        solve(ids,{pair:5 for pair in combinations(ids,2)})


@pytest.mark.parametrize('value,expected', [(0.0005,1),(-0.0005,-1),(0.0015,2),(-0.0015,-2),(0.0004999,0),(-0.0004999,0),(0.0,0),(1000000,1000000000),(-1000000,-1000000000)])
def test_quantization_boundaries(value,expected):
    assert quantize(value)==expected


@pytest.mark.parametrize('value', [math.inf,-math.inf,math.nan,1000001,-1000001])
def test_quantization_rejects_nonfinite_and_overflow(value):
    with pytest.raises(ImportFailure): quantize(value)


def test_invalid_graph_matching_and_corrupt_optimum():
    ids=['a','b','c','d']
    weights=dict(zip(combinations(ids,2),[95,85,10,10,80,25]))
    for invalid in [{},dict(weights, **{'bad':1}), {**weights,('a','a'):1}, {**weights,('a','b'):1.5}, {**weights,('a','b'):1000000001}]:
        with pytest.raises(ImportFailure): solve(ids,invalid)
    for invalid in [[['a','a'],['b','c']],[['a','b']],[['a','b'],['a','d']],[['a','b'],['c','unknown']]]:
        with pytest.raises(ImportFailure): score(ids,weights,invalid,165)
    with pytest.raises(ImportFailure,match='Corrupt'): score(ids,weights,[['a','c'],['b','d']],120)
    # Extreme signed bounds still produce exact safe JS-compatible intermediates.
    extreme={pair:(1000000000 if pair in [('a','b'),('c','d')] else -1000000000) for pair in combinations(ids,2)}
    optimum=solve(ids,extreme)
    assert score(ids,extreme,optimum['pairs'],optimum['optimalTotal'])['scoreTenths']==1000
