"""MENT-FEAT-01: one reviewer's note is stored, not treated as the model."""

from __future__ import annotations

BLIND_JUDGMENTS = frozenset({"quiet", "pause", "forced"})
AGREEMENTS = frozenset({"", "agree", "partial", "disagree"})
DISAGREEMENTS = frozenset({"partial", "disagree"})
CAUSES = frozenset(
    {
        "",
        "position",
        "omission",
        "false_alarm",
        "category",
        "explanation",
        "missing_data",
        "preference",
    }
)
PHASES = frozenset({"blind", "model"})
SIDES = frozenset({"white", "black"})
NOTE_LIMIT = 4000


def _text(value: object, limit: int = NOTE_LIMIT) -> str:
    return str(value or "").strip()[:limit]


def normalize_mental_review(raw: dict) -> dict:
    fen = _text(raw.get("fen_before"), 120)
    if not fen or len(fen.split()) < 2:
        raise ValueError("Falta la FEN de la posición anterior a la jugada.")
    side = _text(raw.get("side_to_move"), 8)
    if side not in SIDES:
        raise ValueError("El turno tiene que ser blancas o negras.")
    judgment = _text(raw.get("blind_judgment"), 16)
    if judgment not in BLIND_JUDGMENTS:
        raise ValueError("Elegí si la posición es tranquila, requiere pausa o es forzada.")
    note = _text(raw.get("blind_note"))
    if not note:
        raise ValueError("Anotá el motivo del juicio.")
    path_key = _text(raw.get("path_key"), 64)
    if not path_key:
        raise ValueError("Falta la rama de la jugada.")
    try:
        ply = int(raw.get("ply"))
    except (TypeError, ValueError) as exc:
        raise ValueError("El ply de la revisión no es válido.") from exc
    if ply < 0:
        raise ValueError("El ply de la revisión no es válido.")
    criticality = _text(raw.get("criticality_agreement"), 16)
    candidates = _text(raw.get("candidate_agreement"), 16)
    cause = _text(raw.get("discrepancy_cause"), 32)
    discrepancy = _text(raw.get("discrepancy_note"))
    if criticality not in AGREEMENTS or candidates not in AGREEMENTS:
        raise ValueError("El acuerdo tiene que ser de acuerdo, parcial o en desacuerdo.")
    if cause not in CAUSES:
        raise ValueError("La causa del desacuerdo no es válida.")
    disagrees = criticality in DISAGREEMENTS or candidates in DISAGREEMENTS
    if disagrees and not cause and not discrepancy:
        raise ValueError("Si no coincidís, anotá la causa o el motivo.")
    phase = "model" if criticality or candidates else "blind"
    rules_version = _text(raw.get("rules_version"), 16) or "v1"
    return {
        "path_key": path_key,
        "ply": ply,
        "fen_before": fen,
        "side_to_move": side,
        "target_move": _text(raw.get("target_move"), 32),
        "rules_version": rules_version,
        "app_version": _text(raw.get("app_version"), 64),
        "blind_judgment": judgment,
        "blind_note": note,
        "human_candidates": _text(raw.get("human_candidates")),
        "criticality_agreement": criticality,
        "candidate_agreement": candidates,
        "discrepancy_cause": cause,
        "discrepancy_note": discrepancy,
        "phase": phase,
    }
