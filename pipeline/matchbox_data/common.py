"""Small deterministic file/validation helpers for the offline boundary."""

from hashlib import sha256
import json
from pathlib import Path
import re
from contextlib import contextmanager
from collections.abc import Iterator
import shutil
import os
import subprocess
import tempfile

from jsonschema import Draft202012Validator


class ImportFailure(ValueError):
    """Invalid source/configuration; never substitute invented data."""


@contextmanager
def staging_directory(output: Path, prefix: str) -> Iterator[Path]:
    """Validate privately, publish without overwriting, then inherit workspace access.

    Windows mkdtemp protects its ACL to the executing account; renaming that
    directory preserves the restriction and can prevent the owner/server from
    reading a completed bundle produced by a sandbox account.
    """
    output = output.resolve()
    output.parent.mkdir(parents=True, exist_ok=True)
    root = output.parent
    if output.exists():
        raise ImportFailure("Output already exists; refusing overwrite.")
    staging = Path(tempfile.mkdtemp(prefix=prefix, dir=root))
    try:
        yield staging
        if output.exists():
            raise ImportFailure("Output appeared during build; refusing overwrite.")
        staging.rename(output)
        if os.name == "nt":
            # Enable inheritance only after the private directory is published.
            # This also keeps other accounts/indexers out of the staged tree.
            result = subprocess.run(["icacls.exe", str(output), "/inheritancelevel:e", "/T", "/Q"], capture_output=True, text=True)
            if result.returncode:
                raise ImportFailure("Published output validated, but workspace permission inheritance failed.")
    finally:
        if staging.exists():
            if staging.is_symlink() or staging.resolve().parent != root:
                raise ImportFailure("Staging cleanup target escaped its output parent.")
            shutil.rmtree(staging)


def canonical_bytes(value: object) -> bytes:
    return (json.dumps(value, ensure_ascii=False, sort_keys=True, indent=2, allow_nan=False) + "\n").encode("utf-8")


def digest(data: bytes) -> str:
    return sha256(data).hexdigest()


def write_json(path: Path, value: object) -> None:
    path.write_bytes(canonical_bytes(value))


def read_json(path: Path) -> object:
    if path.stat().st_size > 16 * 1024 * 1024:
        raise ImportFailure(f"JSON file exceeds size limit: {path.name}")
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (UnicodeError, json.JSONDecodeError) as error:
        raise ImportFailure(f"Invalid JSON: {path.name}") from error


def read_object(path: Path) -> dict:
    value = read_json(path)
    if not isinstance(value, dict):
        raise ImportFailure(f"Expected JSON object: {path.name}")
    return value


def file_digest(path: Path) -> str:
    checksum = sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            checksum.update(block)
    return checksum.hexdigest()


def validate_schema(value: object, name: str) -> None:
    schema = read_json(Path(__file__).parent / "schemas" / name)
    errors = sorted(Draft202012Validator(schema).iter_errors(value), key=lambda error: str(error.path))
    if errors:
        error = errors[0]
        raise ImportFailure(f"{name}: {list(error.path)}: {error.message}")


def safe_id(value: str) -> str:
    if not re.fullmatch(r"[a-z0-9]+(?:[_-][a-z0-9]+)*", value) or len(value) > 128:
        raise ImportFailure(f"Unsafe or unsupported concept ID: {value[:128]!r}")
    return value


def inside(root: Path, relative: str) -> Path:
    if "\\" in relative or ":" in relative or relative.startswith("/") or any(part in {"", ".", ".."} for part in relative.split("/")):
        raise ImportFailure(f"Unsafe relative path: {relative!r}")
    path = root / relative
    if path.is_symlink() or not path.resolve().is_relative_to(root.resolve()):
        raise ImportFailure(f"Path escapes catalog: {relative!r}")
    return path
