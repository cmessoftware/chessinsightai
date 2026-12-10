"""FEAT-107: markdown notes with links, stored on the coach game."""

from __future__ import annotations

from typing import Any

MAX_EXTERNAL_REFERENCES_CHARS = 8000
EXTERNAL_REFERENCES_KEY = "external_references"


def normalize_external_references(raw: str | None) -> str:
    text = (raw or "").strip()
    if len(text) > MAX_EXTERNAL_REFERENCES_CHARS:
        raise ValueError(
            f"Las referencias no pueden pasar de {MAX_EXTERNAL_REFERENCES_CHARS} caracteres."
        )
    return text


def external_references_from_provenance(provenance: Any) -> str:
    if not isinstance(provenance, dict):
        return ""
    return str(provenance.get(EXTERNAL_REFERENCES_KEY) or "")


def provenance_with_external_references(provenance: Any, text: str) -> dict[str, Any]:
    prov = dict(provenance) if isinstance(provenance, dict) else {}
    if text:
        prov[EXTERNAL_REFERENCES_KEY] = text
    else:
        prov.pop(EXTERNAL_REFERENCES_KEY, None)
    return prov
