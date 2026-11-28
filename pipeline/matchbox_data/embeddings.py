"""Profile-driven CSV import. No similarity computation or model inference."""

import csv
from io import StringIO
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from numpy.typing import NDArray

from .common import ImportFailure, digest, read_object, safe_id, validate_schema


@dataclass(frozen=True)
class EmbeddingTable:
    concept_ids: tuple[str, ...]
    dimension_columns: tuple[str, ...]
    vectors: NDArray[np.float64]
    source_sha256: str
    negative_coordinates: int


def load_profile(path: Path) -> dict:
    profile = read_object(path)
    validate_schema(profile, "embedding-profile-v1.schema.json")
    columns = profile["dimensionColumns"]
    if len(columns) != profile["dimensions"] or len(set(columns)) != len(columns) or profile["idColumn"] in columns:
        raise ImportFailure("Profile dimension declarations are inconsistent or duplicate.")
    return profile


def load_embeddings(path: Path, profile: dict) -> EmbeddingTable:
    validate_schema(profile, "embedding-profile-v1.schema.json")
    dimensions = profile["dimensionColumns"]
    if len(dimensions) != profile["dimensions"] or len(set(dimensions)) != len(dimensions) or profile["idColumn"] in dimensions:
        raise ImportFailure("Profile dimension declarations are inconsistent or duplicate.")
    if path.stat().st_size > 256 * 1024 * 1024:
        raise ImportFailure("Embedding CSV exceeds size limit.")
    source_bytes = path.read_bytes()
    source_hash = digest(source_bytes)
    if source_hash != profile["expectedSha256"]:
        raise ImportFailure("Embedding checksum does not match the selected profile.")
    records: dict[str, list[float]] = {}
    try:
        with StringIO(source_bytes.decode("utf-8-sig"), newline="") as stream:
            reader = csv.reader(stream, strict=True)
            header = next(reader, [])
            if len(header) != len(set(header)) or set(header) != {profile["idColumn"], *dimensions}:
                raise ImportFailure("CSV header does not match the declared ID/dimension columns.")
            id_index = header.index(profile["idColumn"])
            positions = [header.index(column) for column in dimensions]
            for line, row in enumerate(reader, start=2):
                if len(row) != len(header):
                    raise ImportFailure(f"Wrong CSV field count on line {line}.")
                concept_id = safe_id(row[id_index])
                if concept_id in records:
                    raise ImportFailure(f"Duplicate concept ID on line {line}: {concept_id}")
                try:
                    vector = [float(row[index]) for index in positions]
                except ValueError as error:
                    raise ImportFailure(f"Nonnumeric coordinate on line {line}.") from error
                if not np.isfinite(vector).all():
                    raise ImportFailure(f"Nonfinite coordinate on line {line}.")
                if not any(value != 0 for value in vector):
                    raise ImportFailure(f"Zero vector on line {line}.")
                if profile["coordinatePolicy"] == "nonnegative" and any(value < 0 for value in vector):
                    raise ImportFailure(f"Negative coordinate forbidden by profile on line {line}.")
                records[concept_id] = vector
                if len(records) > profile["expectedRows"]:
                    raise ImportFailure("CSV contains more concepts than the profile declares.")
    except UnicodeError as error:
        raise ImportFailure("Embedding CSV must be UTF-8.") from error
    except csv.Error as error:
        raise ImportFailure("Malformed CSV syntax.") from error
    if len(records) != profile["expectedRows"]:
        raise ImportFailure("CSV concept count does not match the selected profile.")
    ids = tuple(sorted(records))
    vectors = np.asarray([records[concept_id] for concept_id in ids], dtype="<f8")
    vectors.setflags(write=False)
    return EmbeddingTable(ids, tuple(dimensions), vectors, source_hash, int(np.count_nonzero(vectors < 0)))
