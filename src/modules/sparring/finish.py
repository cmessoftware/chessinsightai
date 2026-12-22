"""Cierre de sesión: mate, tablas, abandono y reloj (SPAR-07)."""

from __future__ import annotations

from datetime import datetime

import chess
from sqlalchemy.orm import Session

from models.sparring_models import (
    SESSION_STATUS_ACTIVE,
    SESSION_STATUS_CANCELLED,
    SESSION_STATUS_CREATED,
    SESSION_STATUS_FINISHED,
    SESSION_STATUS_PAUSED,
    SparringSession,
)
from modules.sparring.moves import current_fen
from modules.sparring.sessions import (
    SparringSessionError,
    SparringSessionStateError,
    _now,
    get_owned_session,
)

RESULT_WHITE = "1-0"
RESULT_BLACK = "0-1"
RESULT_DRAW = "1/2-1/2"


def session_board(row: SparringSession) -> chess.Board:
    board = chess.Board(row.initial_fen)
    for uci in list(row.prior_moves or []) + [move.uci for move in list(row.moves or [])]:
        board.push_uci(uci)
    return board


def _snapshot(row: SparringSession) -> dict:
    return dict(row.model_config_snapshot or {})


def _parse_time_control(time_control: dict | None) -> tuple[int, int] | None:
    if not time_control:
        return None
    if "initial_ms" in time_control:
        initial_ms = int(time_control["initial_ms"])
        increment_ms = int(time_control.get("increment_ms") or 0)
    elif "base_sec" in time_control:
        initial_ms = int(time_control["base_sec"]) * 1000
        increment_ms = int(time_control.get("increment_sec") or 0) * 1000
    else:
        raise SparringSessionError("time_control necesita initial_ms o base_sec")
    if initial_ms <= 0 or increment_ms < 0:
        raise SparringSessionError("time_control inválido")
    return initial_ms, increment_ms


def init_clock(row: SparringSession) -> None:
    parsed = _parse_time_control(row.time_control)
    if parsed is None:
        return
    initial_ms, increment_ms = parsed
    snapshot = _snapshot(row)
    snapshot["clock"] = {
        "white_ms": initial_ms,
        "black_ms": initial_ms,
        "increment_ms": increment_ms,
        "turn_started_at": _now().isoformat(),
    }
    row.model_config_snapshot = snapshot


def _clock(row: SparringSession) -> dict | None:
    clock = _snapshot(row).get("clock")
    return dict(clock) if isinstance(clock, dict) else None


def _side_key(board: chess.Board) -> str:
    return "white_ms" if board.turn == chess.WHITE else "black_ms"


def _elapsed_ms(clock: dict, now: datetime) -> int:
    started = clock.get("turn_started_at")
    if not started:
        return 0
    started_at = datetime.fromisoformat(started)
    return max(0, int((now - started_at).total_seconds() * 1000))


def remaining_ms(row: SparringSession, *, now: datetime | None = None) -> dict | None:
    clock = _clock(row)
    if clock is None:
        return None
    board = chess.Board(current_fen(row))
    moment = now or _now()
    side = _side_key(board)
    left = int(clock[side]) - _elapsed_ms(clock, moment)
    return {
        "white_ms": left if side == "white_ms" else int(clock["white_ms"]),
        "black_ms": left if side == "black_ms" else int(clock["black_ms"]),
        "increment_ms": int(clock.get("increment_ms") or 0),
    }


def apply_turn_clock(row: SparringSession, *, now: datetime | None = None) -> bool:
    """Descuenta el turno actual. True si el reloj se agotó."""
    clock = _clock(row)
    if clock is None:
        return False
    board = chess.Board(current_fen(row))
    moment = now or _now()
    side = _side_key(board)
    left = int(clock[side]) - _elapsed_ms(clock, moment)
    clock[side] = left
    clock["turn_started_at"] = moment.isoformat()
    snapshot = _snapshot(row)
    snapshot["clock"] = clock
    row.model_config_snapshot = snapshot
    return left <= 0


def complete_turn_clock(row: SparringSession, *, now: datetime | None = None) -> bool:
    """Cierra el turno: descuenta, suma incremento y arranca el reloj rival."""
    clock = _clock(row)
    if clock is None:
        return False
    board_before_refresh = chess.Board(current_fen(row))
    # current_fen already includes the move just committed; the side that moved is the opposite of turn.
    moved_white = board_before_refresh.turn == chess.BLACK
    moment = now or _now()
    side = "white_ms" if moved_white else "black_ms"
    left = int(clock[side]) - _elapsed_ms(clock, moment)
    if left <= 0:
        clock[side] = 0
        snapshot = _snapshot(row)
        snapshot["clock"] = clock
        row.model_config_snapshot = snapshot
        return True
    clock[side] = left + int(clock.get("increment_ms") or 0)
    clock["turn_started_at"] = moment.isoformat()
    snapshot = _snapshot(row)
    snapshot["clock"] = clock
    row.model_config_snapshot = snapshot
    return False


def outcome_from_board(board: chess.Board) -> tuple[str, str] | None:
    if board.is_checkmate():
        winner_white = board.turn == chess.BLACK
        return (RESULT_WHITE if winner_white else RESULT_BLACK, "checkmate")
    if board.is_stalemate():
        return (RESULT_DRAW, "stalemate")
    if board.is_insufficient_material():
        return (RESULT_DRAW, "insufficient_material")
    if board.can_claim_threefold_repetition() or board.is_repetition(3):
        return (RESULT_DRAW, "threefold_repetition")
    if board.can_claim_fifty_moves() or board.is_fifty_moves():
        return (RESULT_DRAW, "fifty_moves")
    return None


def _mark_finished(
    row: SparringSession,
    *,
    result: str | None,
    reason: str,
    status: str = SESSION_STATUS_FINISHED,
) -> None:
    now = _now()
    row.status = status
    row.result = result
    row.termination_reason = reason
    row.finished_at = now
    row.updated_at = now
    snapshot = _snapshot(row)
    snapshot.pop("pause_reason", None)
    row.model_config_snapshot = snapshot


def _persist_terminal(db: Session, row: SparringSession) -> SparringSession:
    from modules.sparring.outbox import enqueue_session_finished

    enqueue_session_finished(db, row)
    db.commit()
    db.refresh(row)
    return row


def settle_if_over(db: Session, row: SparringSession) -> SparringSession:
    if row.status not in (SESSION_STATUS_ACTIVE, SESSION_STATUS_PAUSED):
        return row
    outcome = outcome_from_board(session_board(row))
    if outcome is None:
        return row
    result, reason = outcome
    _mark_finished(row, result=result, reason=reason)
    return _persist_terminal(db, row)


def settle_timeout(db: Session, row: SparringSession) -> SparringSession:
    if row.status != SESSION_STATUS_ACTIVE:
        return row
    clock = remaining_ms(row)
    if clock is None:
        return row
    board = chess.Board(current_fen(row))
    side = _side_key(board)
    if clock[side] > 0:
        return row
    loser_white = board.turn == chess.WHITE
    if board.has_insufficient_material(not board.turn):
        _mark_finished(row, result=RESULT_DRAW, reason="timeout_insufficient_material")
    else:
        _mark_finished(
            row,
            result=RESULT_BLACK if loser_white else RESULT_WHITE,
            reason="timeout",
        )
    return _persist_terminal(db, row)


def adjourn_session(db: Session, session_id: str, owner_user_id: int) -> SparringSession:
    """Suspende una partida sin ritmo. La posición queda y se puede retomar."""
    row = get_owned_session(db, session_id, owner_user_id)
    if row.time_control:
        raise SparringSessionError("Solo se puede suspender una partida sin ritmo")
    snapshot = _snapshot(row)
    if row.status == SESSION_STATUS_PAUSED and snapshot.get("pause_reason") == "adjourn":
        return row
    if row.status != SESSION_STATUS_ACTIVE:
        raise SparringSessionStateError(
            f"No se puede suspender una sesión en estado {row.status}"
        )
    row = settle_if_over(db, row)
    if row.status == SESSION_STATUS_FINISHED:
        return row
    snapshot = _snapshot(row)
    snapshot["pause_reason"] = "adjourn"
    row.model_config_snapshot = snapshot
    row.status = SESSION_STATUS_PAUSED
    row.updated_at = _now()
    db.commit()
    db.refresh(row)
    return row


def finish_session(
    db: Session,
    session_id: str,
    owner_user_id: int,
    *,
    reason: str = "resign",
) -> SparringSession:
    row = get_owned_session(db, session_id, owner_user_id)
    if row.status in (SESSION_STATUS_FINISHED, SESSION_STATUS_CANCELLED):
        return row
    if row.status == SESSION_STATUS_CREATED:
        raise SparringSessionStateError("No se puede cerrar una sesión que no empezó")

    row = settle_timeout(db, row)
    if row.status in (SESSION_STATUS_FINISHED, SESSION_STATUS_CANCELLED):
        return row
    row = settle_if_over(db, row)
    if row.status == SESSION_STATUS_FINISHED:
        return row

    wanted = (reason or "resign").strip().lower()
    human_white = row.human_color == "white"
    if wanted == "resign":
        _mark_finished(
            row,
            result=RESULT_BLACK if human_white else RESULT_WHITE,
            reason="resignation",
        )
    elif wanted == "abandon":
        _mark_finished(
            row,
            result=RESULT_BLACK if human_white else RESULT_WHITE,
            reason="abandon",
            status=SESSION_STATUS_CANCELLED,
        )
    else:
        raise SparringSessionError("reason debe ser resign o abandon")
    return _persist_terminal(db, row)
