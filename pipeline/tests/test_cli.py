"""Smoke-test the installed package through its public module entry point."""

import subprocess
import sys


def test_offline_cli_help() -> None:
    result = subprocess.run(
        [sys.executable, "-m", "matchbox_data", "--help"],
        capture_output=True,
        text=True,
        check=True,
    )
    assert "catalog import and validation" in result.stdout
    assert "import" in result.stdout
    assert "validate" in result.stdout
    assert result.stderr == ""
