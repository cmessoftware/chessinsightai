"""FEAT-107 — external reference notes."""

from __future__ import annotations

import sys
from pathlib import Path

import pytest

SRC_DIR = Path(__file__).resolve().parents[2] / "src"
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))

from modules.module07.external_references import (  # noqa: E402
    external_references_from_provenance,
    normalize_external_references,
    provenance_with_external_references,
)


def test_notes_roundtrip_and_clear():
    stored = provenance_with_external_references(
        {"lichess_id": "abc"},
        "[Libro](https://ejemplo.com)",
    )
    assert stored["lichess_id"] == "abc"
    assert external_references_from_provenance(stored) == "[Libro](https://ejemplo.com)"
    cleared = provenance_with_external_references(stored, "")
    assert "external_references" not in cleared
    assert cleared["lichess_id"] == "abc"


def test_notes_reject_more_than_8000_characters():
    with pytest.raises(ValueError, match="8000"):
        normalize_external_references("a" * 8001)
    assert normalize_external_references("  nota  ") == "nota"
