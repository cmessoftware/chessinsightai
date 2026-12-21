"""Publicación de eventos de sparring en el outbox (SPAR-11)."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from models.outbox_models import OutboxEvent
from models.sparring_models import SparringMove, SparringSession

SCHEMA_VERSION = 1
EVENT_SESSION_STARTED = "sparring.session_started"
EVENT_MOVE_COMMITTED = "sparring.move_committed"
EVENT_SESSION_FINISHED = "sparring.session_finished"
EVENT_ANALYSIS_COMPLETED = "analysis.completed"


def _now() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def enqueue_outbox(
    db: Session,
    *,
    event_type: str,
    actor_user_id: int | None,
    source_id: str,
    dedup_key: str,
    payload: dict,
) -> OutboxEvent:
    """Agrega el evento a la sesión actual. El llamador hace el commit."""
    existing = (
        db.query(OutboxEvent)
        .filter(
            OutboxEvent.event_type == event_type,
            OutboxEvent.dedup_key == dedup_key,
        )
        .one_or_none()
    )
    if existing is not None:
        return existing
    row = OutboxEvent(
        id=str(uuid.uuid4()),
        event_type=event_type,
        schema_version=SCHEMA_VERSION,
        actor_user_id=actor_user_id,
        source_id=source_id,
        dedup_key=dedup_key,
        payload=payload,
        created_at=_now(),
    )
    db.add(row)
    return row


def event_to_dict(row: OutboxEvent) -> dict:
    return {
        "event_id": row.id,
        "event_type": row.event_type,
        "schema_version": row.schema_version,
        "actor_user_id": row.actor_user_id,
        "source_id": row.source_id,
        "payload": row.payload,
        "created_at": row.created_at.isoformat() if row.created_at else None,
    }


def list_session_events(db: Session, session_id: str) -> list[dict]:
    rows = (
        db.query(OutboxEvent)
        .filter(OutboxEvent.source_id == session_id)
        .order_by(OutboxEvent.created_at.asc(), OutboxEvent.id.asc())
        .all()
    )
    return [event_to_dict(row) for row in rows]


def enqueue_session_started(db: Session, row: SparringSession) -> None:
    snapshot = dict(row.model_config_snapshot or {})
    enqueue_outbox(
        db,
        event_type=EVENT_SESSION_STARTED,
        actor_user_id=row.owner_user_id,
        source_id=row.id,
        dedup_key=row.id,
        payload={
            "session_id": row.id,
            "human_color": row.human_color,
            "mode": row.mode,
            "bot_elo": snapshot.get("bot_elo"),
            "origin": snapshot.get("origin"),
        },
    )


def enqueue_move_committed(db: Session, row: SparringSession, move: SparringMove) -> None:
    enqueue_outbox(
        db,
        event_type=EVENT_MOVE_COMMITTED,
        actor_user_id=row.owner_user_id,
        source_id=row.id,
        dedup_key=f"{row.id}:{move.ply}",
        payload={
            "session_id": row.id,
            "ply": move.ply,
            "uci": move.uci,
            "actor": move.actor,
        },
    )


def enqueue_session_finished(db: Session, row: SparringSession) -> None:
    enqueue_outbox(
        db,
        event_type=EVENT_SESSION_FINISHED,
        actor_user_id=row.owner_user_id,
        source_id=row.id,
        dedup_key=row.id,
        payload={
            "session_id": row.id,
            "status": row.status,
            "result": row.result,
            "termination_reason": row.termination_reason,
        },
    )


def enqueue_analysis_completed(
    db: Session,
    *,
    owner_user_id: int,
    session_id: str,
    job_id: str,
    coach_game_id: str,
) -> None:
    enqueue_outbox(
        db,
        event_type=EVENT_ANALYSIS_COMPLETED,
        actor_user_id=owner_user_id,
        source_id=session_id,
        dedup_key=f"{session_id}:{job_id}",
        payload={
            "session_id": session_id,
            "job_id": job_id,
            "coach_game_id": coach_game_id,
            "source": "sparring",
        },
    )
