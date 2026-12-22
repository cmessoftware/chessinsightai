"""Sesiones de sparring: alta, lectura y paso a activa (SPAR-04)."""

from __future__ import annotations

import os
import uuid
from datetime import datetime, timezone

import chess
from sqlalchemy.orm import Session

from models.sparring_models import (
    SESSION_STATUS_ACTIVE,
    SESSION_STATUS_CREATED,
    SESSION_STATUS_PAUSED,
    SparringSession,
)

START_FEN = chess.STARTING_FEN
ALLOWED_COLORS = frozenset({"white", "black"})
ALLOWED_MODES = frozenset({"normal", "conversion", "resistance", "plan"})
POSITION_MODES = frozenset({"conversion", "resistance"})
RATING_MIN = 1100
RATING_MAX = 1900
DEFAULT_ELO = 1600


class SparringSessionError(ValueError):
    """Pedido de sesión inválido."""


class SparringSessionNotFound(LookupError):
    """La sesión no existe o no es del usuario."""


class SparringSessionStateError(RuntimeError):
    """La transición de estado no corresponde."""


def _now() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def _clamp_elo(value: int) -> int:
    return max(RATING_MIN, min(RATING_MAX, int(value)))


def _replay(initial_fen: str, prior_moves: list[str]) -> str:
    try:
        board = chess.Board(initial_fen)
    except ValueError as exc:
        raise SparringSessionError("FEN inicial inválida") from exc
    if not board.is_valid():
        raise SparringSessionError("FEN inicial inválida")
    for uci in prior_moves:
        try:
            move = chess.Move.from_uci(uci)
        except ValueError as exc:
            raise SparringSessionError(f"Jugada previa inválida: {uci}") from exc
        if move not in board.legal_moves:
            raise SparringSessionError(f"Jugada previa ilegal: {uci}")
        board.push(move)
    return board.fen()


def session_to_dict(row: SparringSession) -> dict:
    prior = list(row.prior_moves or [])
    played = [move.uci for move in list(row.moves or [])]
    return {
        "id": row.id,
        "owner_user_id": row.owner_user_id,
        "initial_fen": row.initial_fen,
        "prior_moves": prior,
        "history_complete": bool(row.history_complete),
        "current_fen": _replay(row.initial_fen, prior + played),
        "moves": [
            {
                "ply": move.ply,
                "uci": move.uci,
                "actor": move.actor,
                "resulting_fen": move.resulting_fen,
                "request_id": move.request_id,
            }
            for move in list(row.moves or [])
        ],
        "human_color": row.human_color,
        "mode": row.mode,
        "time_control": row.time_control,
        "model_config_snapshot": row.model_config_snapshot,
        "pause_reason": (row.model_config_snapshot or {}).get("pause_reason"),
        "plan_version_id": row.plan_version_id,
        "exercise_version_id": row.exercise_version_id,
        "origin": (row.model_config_snapshot or {}).get("origin"),
        "status": row.status,
        "result": row.result,
        "termination_reason": row.termination_reason,
        "created_at": row.created_at.isoformat() if row.created_at else None,
        "started_at": row.started_at.isoformat() if row.started_at else None,
        "finished_at": row.finished_at.isoformat() if row.finished_at else None,
        "clock": (row.model_config_snapshot or {}).get("clock"),
        "think_time": (row.model_config_snapshot or {}).get("think_time"),
    }


def create_session(
    db: Session,
    *,
    owner_user_id: int,
    human_color: str,
    initial_fen: str | None = None,
    prior_moves: list[str] | None = None,
    history_complete: bool = True,
    mode: str = "normal",
    time_control: dict | None = None,
    bot_elo: int = DEFAULT_ELO,
    human_elo: int = DEFAULT_ELO,
    plan_version_id: str | None = None,
    exercise_version_id: str | None = None,
    pgn: str | None = None,
    pgn_ply: int | None = None,
    think_time=None,
) -> SparringSession:
    color = (human_color or "").strip().lower()
    if color not in ALLOWED_COLORS:
        raise SparringSessionError("human_color debe ser white o black")
    mode_name = (mode or "normal").strip().lower()
    if mode_name not in ALLOWED_MODES:
        raise SparringSessionError("El modo debe ser normal, conversion, resistance o plan")
    from modules.sparring.origin import resolve_session_origin

    resolved = resolve_session_origin(
        initial_fen=initial_fen,
        prior_moves=prior_moves,
        history_complete=history_complete,
        pgn=pgn,
        pgn_ply=pgn_ply,
        exercise_version_id=exercise_version_id,
    )
    fen = resolved["initial_fen"]
    moves = resolved["prior_moves"]
    history_complete = resolved["history_complete"]
    exercise_version_id = resolved["origin"]["exercise_version_id"]
    plan_id = (plan_version_id or "").strip() or None
    if mode_name == "plan" and not plan_id:
        raise SparringSessionError("El modo plan necesita plan_version_id")
    if mode_name in POSITION_MODES and resolved["origin"]["kind"] == "start":
        raise SparringSessionError("Conversión y resistencia empiezan desde FEN, PGN o ejercicio")
    plan_version_id = plan_id
    _replay(fen, moves)
    if time_control is not None:
        from modules.sparring.finish import _parse_time_control

        _parse_time_control(time_control)
    from modules.sparring.think_time import parse_think_time

    snapshot = {
        "provider": (os.environ.get("MAIA_PROVIDER") or "maia3").strip().lower(),
        "bot_elo": _clamp_elo(bot_elo),
        "human_elo": _clamp_elo(human_elo),
        "origin": resolved["origin"],
        "mode": mode_name,
        "plan_version_id": plan_version_id,
        "think_time": parse_think_time(think_time),
    }
    now = _now()
    row = SparringSession(
        id=str(uuid.uuid4()),
        owner_user_id=owner_user_id,
        initial_fen=fen,
        prior_moves=moves,
        history_complete=bool(history_complete),
        human_color=color,
        mode=mode_name,
        time_control=time_control,
        model_config_snapshot=snapshot,
        plan_version_id=plan_version_id,
        exercise_version_id=exercise_version_id,
        status=SESSION_STATUS_CREATED,
        created_at=now,
        updated_at=now,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


def list_adjourned_sessions(db: Session, owner_user_id: int) -> list[dict]:
    rows = (
        db.query(SparringSession)
        .filter(
            SparringSession.owner_user_id == owner_user_id,
            SparringSession.status == SESSION_STATUS_PAUSED,
        )
        .order_by(SparringSession.updated_at.desc())
        .all()
    )
    return [
        session_to_dict(row)
        for row in rows
        if (row.model_config_snapshot or {}).get("pause_reason") == "adjourn"
    ]


def get_owned_session(db: Session, session_id: str, owner_user_id: int) -> SparringSession:
    row = db.get(SparringSession, session_id)
    if row is None or row.owner_user_id != owner_user_id:
        raise SparringSessionNotFound(session_id)
    return row


def start_session(db: Session, session_id: str, owner_user_id: int) -> SparringSession:
    row = get_owned_session(db, session_id, owner_user_id)
    if row.status == SESSION_STATUS_ACTIVE:
        return row
    if row.status == SESSION_STATUS_PAUSED:
        snapshot = dict(row.model_config_snapshot or {})
        snapshot.pop("pause_reason", None)
        row.model_config_snapshot = snapshot
        row.status = SESSION_STATUS_ACTIVE
        row.updated_at = _now()
        db.commit()
        db.refresh(row)
        return row
    if row.status != SESSION_STATUS_CREATED:
        raise SparringSessionStateError(
            f"No se puede activar una sesión en estado {row.status}"
        )
    row.status = SESSION_STATUS_ACTIVE
    row.started_at = _now()
    row.updated_at = row.started_at
    from modules.sparring.finish import init_clock
    from modules.sparring.outbox import enqueue_session_started

    init_clock(row)
    enqueue_session_started(db, row)
    db.commit()
    db.refresh(row)
    return row

