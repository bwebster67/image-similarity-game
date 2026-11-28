"""Independent, test-only oracle. This is not a production solver or generator."""

from fractions import Fraction
from hashlib import sha256
from itertools import combinations
import json
from pathlib import Path

from jsonschema import Draft202012Validator
import pytest


ROOT = Path(__file__).resolve().parents[2]
FIXTURES = ROOT / "tests" / "fixtures"


def load(path):
    return json.loads(path.read_text(encoding="utf-8"))


def enumerate_totals(ids, weights):
    if not ids:
        yield 0
        return
    first, *rest = ids
    for index, partner in enumerate(rest):
        remaining = rest[:index] + rest[index + 1:]
        for total in enumerate_totals(remaining, weights):
            yield weights[tuple(sorted((first, partner)))] + total


@pytest.mark.parametrize("path,count", [
    (FIXTURES / "golden-v1.json", 3),
    (FIXTURES / "tied-v1.json", 3),
    (ROOT / "public/demo/standard-v1.json", 10395),
    (ROOT / "public/demo/tutorial-v1.json", 105),
    (ROOT / "public/demo/ties-v1.json", 10395),
    (ROOT / "public/demo/standard-v2.json", 105),
    (ROOT / "public/demo/ties-v2.json", 105),
])
def test_schema_and_independent_exact_optimum(path, count):
    puzzle = load(path)
    schema = load(ROOT / "schemas/puzzle-v1.schema.json")
    Draft202012Validator.check_schema(schema)
    Draft202012Validator(schema).validate(puzzle)
    ids = sorted(card["conceptId"] for card in puzzle["cards"])
    weights = {tuple(edge["pair"]): edge["weight"] for edge in puzzle["edges"]}
    assert list(weights) == list(combinations(ids, 2))
    assert len(weights) == len(puzzle["edges"])
    totals = list(enumerate_totals(ids, weights))
    assert len(totals) == count
    assert max(totals) == puzzle["solution"]["optimalTotal"]
    solution = puzzle["solution"]["pairs"]
    assert sorted(id_ for pair in solution for id_ in pair) == ids
    assert sum(weights[tuple(pair)] for pair in solution) == max(totals)
    assert sum(weights.values()) == puzzle["edgeTotal"]
    assert Fraction(sum(totals), count) == Fraction(puzzle["edgeTotal"], len(ids) - 1)
    assert (len(ids) - 1) * max(totals) > puzzle["edgeTotal"]
    used = set()
    greedy = 0
    for pair, weight in sorted(weights.items(), key=lambda edge: (-edge[1], edge[0])):
        if not used.intersection(pair):
            used.update(pair)
            greedy += weight
    if puzzle["puzzleId"] not in {"tied-four", "synthetic-ties"}:
        assert greedy < max(totals), "Fixture must retain its original greedy trap"


def test_shared_score_vectors_use_exact_integer_arithmetic():
    for vector in load(FIXTURES / "score-vectors.json"):
        puzzle = load(FIXTURES / vector["fixture"])
        weights = {tuple(edge["pair"]): edge["weight"] for edge in puzzle["edges"]}
        pairs = vector["pairs"]
        assert sorted(id_ for pair in pairs for id_ in pair) == sorted(card["conceptId"] for card in puzzle["cards"])
        total = sum(weights[tuple(sorted(pair))] for pair in pairs)
        optimum = puzzle["solution"]["optimalTotal"]
        factor = len(puzzle["cards"]) - 1
        numerator = factor * total - puzzle["edgeTotal"]
        denominator = factor * optimum - puzzle["edgeTotal"]
        assert total == vector["total"]
        assert (1000 * max(0, numerator)) // denominator == vector["scoreTenths"]
        assert (total == optimum) == vector["perfect"]


def test_degenerate_fixture_has_no_scoring_denominator():
    puzzle = load(FIXTURES / "degenerate-v1.json")
    Draft202012Validator(load(ROOT / "schemas/puzzle-v1.schema.json")).validate(puzzle)
    assert (len(puzzle["cards"]) - 1) * puzzle["solution"]["optimalTotal"] == puzzle["edgeTotal"]


def test_original_fixture_checksums_and_served_references():
    manifest = load(FIXTURES / "provenance.json")
    assert manifest["rights"] == "project-authored-fixture"
    assert manifest["publicReleaseApproved"] is False
    for entry in manifest["files"]:
        path = ROOT / entry["path"]
        assert path.resolve().is_relative_to(ROOT)
        assert sha256(path.read_bytes()).hexdigest() == entry["sha256"]
    recorded = {entry["path"] for entry in manifest["files"]}
    index = load(ROOT / "public/demo/index-v2.json")
    Draft202012Validator(load(ROOT / "schemas/index-v1.schema.json")).validate(index)
    assert sum(entry["kind"] == "practice" for entry in index["puzzles"]) >= 2
    assert sum(entry["kind"] == "tutorial" for entry in index["puzzles"]) == 1
    assert len({entry["puzzleId"] for entry in index["puzzles"]}) == len(index["puzzles"])
    for entry in index["puzzles"]:
        puzzle = load(ROOT / "public" / entry["path"])
        assert len(puzzle["cards"]) == 8
        assert (puzzle["puzzleId"], puzzle["revision"], puzzle["kind"]) == (entry["puzzleId"], entry["revision"], entry["kind"])
        assert "public/" + entry["path"] in recorded
        for card in puzzle["cards"]:
            asset = ROOT / "public" / card["imagePath"]
            assert asset.is_file()
            assert str(asset.relative_to(ROOT)).replace("\\", "/") in recorded


def test_portable_progress_schema():
    schema = load(ROOT / "schemas/progress-v1.schema.json")
    Draft202012Validator.check_schema(schema)
    validator = Draft202012Validator(schema)
    for name in ["progress-draft-v1.json", "progress-completed-v1.json"]:
        record = load(FIXTURES / name)
        validator.validate(record)
        assert "history" not in record and "selected" not in record
        record["schemaVersion"] = 99
        assert not validator.is_valid(record)
