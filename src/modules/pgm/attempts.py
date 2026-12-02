"""PGM-FEAT-07: append-only attempt history per user, game and GM color."""

from __future__ import annotations

from typing import Any

from sqlalchemy.orm import Session

from models.module07_models import PgmAttempt

MAX_PLIES = 400


def summarize_attempts(scores: list[int]) -> dict[str, int | None]:
    """Best score is the accumulated mark. A sum is not comparable across retries."""
    if not scores:
        return {"attempt_count": 0, "best_score": None}
    return {"attempt_count": len(scores), "best_score": max(scores)}


def _clean_ply(row: Any) -> dict[str, Any] | None:
    if not isinstance(row, dict):
        return None
    outcome = row.get("outcome")
    if outcome not in ("exact", "revealed"):
        return None
    hints = row.get("hintsUsed", row.get("hints_used", 0))
    try:
        hints_used = max(0, min(3, int(hints)))
    except (TypeError, ValueError):
        hints_used = 0
    engine = row.get("engineCpLoss", row.get("engine_cp_loss"))
    engine_cp = None
    if isinstance(engine, (int, float)) and engine >= 0:
        engine_cp = float(engine)
    san = row.get("san")
    return {
        "outcome": outcome,
        "hints_used": hints_used,
        "san": str(san)[:16] if san else None,
        "engine_cp_loss": engine_cp,
    }


def normalize_ply_scores(rows: list[Any] | None, *, plies: int) -> list[dict[str, Any]]:
    cleaned = [item for item in (_clean_ply(row) for row in (rows or [])) if item]
    return cleaned[: min(plies, MAX_PLIES)]


def list_attempts(
    db: Session,
    *,
    user_id: int,
    game_id: str,
    gm_color: str,
) -> list[PgmAttempt]:
    return (
        db.query(PgmAttempt)
        .filter(
            PgmAttempt.user_id == user_id,
            PgmAttempt.game_id == game_id,
            PgmAttempt.gm_color == gm_color,
        )
        .order_by(PgmAttempt.created_at.desc(), PgmAttempt.id.desc())
        .all()
    )


def attempt_history(db: Session, *, user_id: int, game_id: str, gm_color: str) -> dict[str, Any]:
    rows = list_attempts(db, user_id=user_id, game_id=game_id, gm_color=gm_color)
    summary = summarize_attempts([row.score for row in rows])
    return {
        "items": [_attempt_json(row) for row in rows],
        **summary,
    }


def record_attempt(
    db: Session,
    *,
    user_id: int,
    game_id: str,
    gm_color: str,
    score: int,
    average_cp_loss: float | None,
    plies: int,
    ply_scores: list[Any] | None,
) -> dict[str, Any]:
    row = PgmAttempt(
        user_id=user_id,
        game_id=game_id,
        gm_color=gm_color,
        score=int(score),
        average_cp_loss=average_cp_loss,
        plies=int(plies),
        ply_scores=normalize_ply_scores(ply_scores, plies=int(plies)),
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    history = attempt_history(db, user_id=user_id, game_id=game_id, gm_color=gm_color)
    return {"attempt": _attempt_json(row), **history}


def _attempt_json(row: PgmAttempt) -> dict[str, Any]:
    created = row.created_at.isoformat() if row.created_at else None
    return {
        "id": row.id,
        "game_id": row.game_id,
        "gm_color": row.gm_color,
        "score": row.score,
        "average_cp_loss": row.average_cp_loss,
        "plies": row.plies,
        "created_at": created,
    }
