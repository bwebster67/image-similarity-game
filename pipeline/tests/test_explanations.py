from copy import deepcopy
from pathlib import Path

import numpy as np
import pytest

from explanation_cases import make_case
from matchbox_data.common import ImportFailure, read_object
from matchbox_data.explanations import make_explanations, validate_explanations
from matchbox_data.puzzles import validate_puzzle


def test_shared_golden_is_current_and_faithful():
    case = make_case()
    assert case == read_object(Path("tests/fixtures/dimension-explanations-v1.json"))
    validate_puzzle(case["puzzle"])
    first, second = case["explanations"]["pairs"]
    assert [d["contribution"] for d in first["dimensions"]] == [9, 4, 2]
    assert first["dimensions"][1]["bothNegative"]
    assert len(second["dimensions"]) == 1
    assert sum(edge["weight"] for edge in case["puzzle"]["edges"]) == 16000


def test_ranking_ties_zero_negative_and_dimension_order():
    case = make_case()
    vectors = np.array([[1, 1, 1, 0, -1], [1, 1, 1, 2, 1], [1, 0, 0, 0, 0], [-1, 0, 0, 0, 0]], dtype=float)
    value = make_explanations(case["puzzle"], case["catalog"], vectors)
    assert [d["dimensionId"] for d in value["pairs"][0]["dimensions"]] == [0, 1, 2]
    assert value["pairs"][1]["dimensions"] == []
    case["catalog"]["embedding"]["dimensionColumns"] = ["other", "new"]
    value = make_explanations(case["puzzle"], case["catalog"], vectors[:, :2])
    assert [d["label"] for d in value["pairs"][0]["dimensions"]] == ["other", "new"]
    vectors[0, 0] = np.inf
    with pytest.raises(ImportFailure, match="Nonfinite"):
        make_explanations(case["puzzle"], case["catalog"], vectors)


def test_other_metrics_require_an_explicit_explanation_algorithm():
    case = make_case()
    case["catalog"]["embedding"]["metricConfig"]["normalization"] = "l2"
    with pytest.raises(ImportFailure, match="Unsupported explanation metric"):
        make_explanations(case["puzzle"], case["catalog"], np.array(case["vectors"]))


@pytest.mark.parametrize("case_name", ["model", "source", "pairs", "duplicate", "order", "nonfinite", "blank"])
def test_invalid_explanations_rejected(case_name):
    case = make_case()
    value = deepcopy(case["explanations"])
    if case_name == "model": value["metricVersion"] = "dot-" + "0" * 64
    elif case_name == "source": value["sourceCatalogSha256"] = "0" * 64
    elif case_name == "pairs": value["pairs"].reverse()
    elif case_name == "duplicate": value["pairs"][0]["dimensions"][1]["dimensionId"] = 0
    elif case_name == "order": value["pairs"][0]["dimensions"].reverse()
    elif case_name == "nonfinite": value["pairs"][0]["dimensions"][0]["contribution"] = float("inf")
    else: value["pairs"][0]["dimensions"][0]["label"] = " "
    with pytest.raises(ImportFailure):
        validate_explanations(value, case["puzzle"])
