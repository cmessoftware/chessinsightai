"""Jugadas de sparring con expected_ply y request_id (SPAR-05)."""

from __future__ import annotations

import uuid

import chess
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from models.sparring_models import (
    MOVE_ACTOR_HUMAN,
    SESSION_STATUS_ACTIVE,
    SparringMove,
    SparringSession,
)
from modules.sparring.sessions import (
    SparringSessionError,
    SparringSessionStateError,
    _now,
    _replay,
    get_owned_session,
)


class SparringMoveConflict(RuntimeError):
    """El ply, el request_id o el turno no coinciden."""


def played_uci(row: SparringSession) -> list[str]:
    return [move.uci for move in list(row.moves or [])]


def current_fen(row: SparringSession) -> str:
    prior = list(row.prior_moves or [])
    return _replay(row.initial_fen, prior + played_uci(row))


def next_ply(row: SparringSession) -> int:
    return len(list(row.prior_moves or [])) + len(list(row.moves or [])) + 1


def move_to_dict(move: SparringMove) -> dict:
    return {
        "id": move.id,
        "session_id": move.session_id,
        "ply": move.ply,
        "uci": move.uci,
        "actor": move.actor,
        "resulting_fen": move.resulting_fen,
        "elapsed_ms": move.elapsed_ms,
        "clock_state": move.clock_state,
        "request_id": move.request_id,
        "prediction_id": move.prediction_id,
        "created_at": move.created_at.isoformat() if move.created_at else None,
    }


def _human_to_move(row: SparringSession, fen: str) -> bool:
    board = chess.Board(fen)
    human_is_white = row.human_color == "white"
    return board.turn == (chess.WHITE if human_is_white else chess.BLACK)


def _existing_request(db: Session, session_id: str, request_id: str) -> SparringMove | None:
    return (
        db.query(SparringMove)
        .filter(
            SparringMove.session_id == session_id,
            SparringMove.request_id == request_id,
        )
        .one_or_none()
    )


def commit_human_move(
    db: Session,
    session_id: str,
    owner_user_id: int,
    *,
    uci: str,
    expected_ply: int,
    request_id: str,
    elapsed_ms: int | None = None,
    clock_state: dict | None = None,
) -> tuple[SparringSession, SparringMove]:
    row = get_owned_session(db, session_id, owner_user_id)
    request_key = (request_id or "").strip()
    if not request_key or len(request_key) > 64:
        raise SparringSessionError("request_id es obligatorio y admite hasta 64 caracteres")
    move_uci = (uci or "").strip()
    if not move_uci:
        raise SparringSessionError("uci es obligatorio")

    existing = _existing_request(db, row.id, request_key)
    if existing is not None:
        if existing.uci == move_uci and existing.ply == int(expected_ply):
            return row, existing
        raise SparringMoveConflict("request_id ya se usó con otro contenido")

    if row.status != SESSION_STATUS_ACTIVE:
        raise SparringSessionStateError(
            f"No se puede jugar una sesión en estado {row.status}"
        )

    from modules.sparring.finish import complete_turn_clock, settle_timeout

    row = settle_timeout(db, row)
    if row.status != SESSION_STATUS_ACTIVE:
        raise SparringSessionStateError("Se agotó el reloj")

    ply = next_ply(row)
    if int(expected_ply) != ply:
        raise SparringMoveConflict(
            f"expected_ply {expected_ply} no coincide con el ply actual {ply}"
        )

    fen = current_fen(row)
    if not _human_to_move(row, fen):
        raise SparringMoveConflict("Ahora mueve el rival")

    board = chess.Board(fen)
    try:
        move = chess.Move.from_uci(move_uci)
    except ValueError as exc:
        raise SparringSessionError(f"Jugada inválida: {move_uci}") from exc
    if move not in board.legal_moves:
        raise SparringSessionError(f"Jugada ilegal: {move_uci}")
    board.push(move)

    recorded = SparringMove(
        id=str(uuid.uuid4()),
        session_id=row.id,
        ply=ply,
        uci=move_uci,
        actor=MOVE_ACTOR_HUMAN,
        resulting_fen=board.fen(),
        elapsed_ms=elapsed_ms,
        clock_state=clock_state,
        request_id=request_key,
        created_at=_now(),
    )
    db.add(recorded)
    row.updated_at = recorded.created_at
    from modules.sparring.outbox import enqueue_move_committed

    enqueue_move_committed(db, row, recorded)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        replayed = _existing_request(db, session_id, request_key)
        if replayed is not None and replayed.uci == move_uci and replayed.ply == int(expected_ply):
            fresh = get_owned_session(db, session_id, owner_user_id)
            return fresh, replayed
        raise SparringMoveConflict("Ese ply ya está registrado") from exc
    db.refresh(row)
    db.refresh(recorded)
    if complete_turn_clock(row):
        db.commit()
        settle_timeout(db, row)
        db.refresh(row)
    else:
        db.commit()
        db.refresh(row)
    from modules.sparring.finish import settle_if_over

    settle_if_over(db, row)
    db.refresh(row)
    db.refresh(recorded)
    return row, recorded
