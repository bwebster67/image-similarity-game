"""Versioned, deterministic offline dot products; no browser matrices."""

from pathlib import Path
from importlib.metadata import version
import platform

import numpy as np

from .common import ImportFailure, canonical_bytes, digest
from .matching import MAX_WEIGHT

METRIC_VERSION = "signed-dot-q1000-v1"


def compute_metric(catalog: dict, root: Path) -> tuple[dict, np.ndarray, np.ndarray]:
    config = catalog["embedding"]["metricConfig"]
    if config != {"operation": "dot", "normalization": "none", "quantization": {
        "version": "signed-half-away-q1000-v1", "scale": 1000, "rule": "half-away-from-zero"}}:
        raise ImportFailure("Unsupported metric configuration.")
    vectors = np.load(root / catalog["embedding"]["vectorsPath"], allow_pickle=False)
    # Fixed reduction order avoids a thread/BLAS-dependent near-boundary sum.
    with np.errstate(over="ignore", invalid="ignore"):
        raw = np.einsum("ik,jk->ij", vectors, vectors, optimize=False)
        # Self-pairs are forbidden; no diagonal score participates in bounds or caches.
        np.fill_diagonal(raw, 0.0)
        scaled = np.floor(np.abs(raw) * 1000 + 0.5)
    if not np.isfinite(raw).all() or not np.isfinite(scaled).all() or np.any(scaled > MAX_WEIGHT):
        raise ImportFailure("Metric contains nonfinite or out-of-bounds weights.")
    weights = (np.sign(raw) * scaled).astype("<i8")
    upper = np.triu_indices(len(vectors), k=1)
    identity = {"algorithm": METRIC_VERSION, "embedding": catalog["embedding"],
                "tools": {"python": platform.python_version(), "numpy": version("numpy")}}
    metric_hash = digest(canonical_bytes(identity))
    metric = {"metricVersion": f"dot-{metric_hash}", "identity": identity,
              "audit": {"edges": len(raw[upper]), "rawNegativeEdges": int(np.count_nonzero(raw[upper] < 0)),
                        "negativeEdges": int(np.count_nonzero(weights[upper] < 0)),
                        "zeroEdges": int(np.count_nonzero(weights[upper] == 0)),
                        "minimumWeight": int(weights[upper].min()), "maximumWeight": int(weights[upper].max())}}
    return metric, weights, raw
