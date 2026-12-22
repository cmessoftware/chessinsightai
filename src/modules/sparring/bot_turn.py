"""Turno del bot: Maia, latencia, timeout y pausa (SPAR-06)."""

from __future__ import annotations

import os
import time
import uuid

import chess
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from models.sparring_models import (
    MOVE_ACTOR_BOT,
    SESSION_STATUS_ACTIVE,
    SESSION_STATUS_PAUSED,
    SparringModelPrediction,
    SparringMove,
    SparringSession,
)
from modules.sparring.maia_adapter import IllegalBotMoveError, MaiaEngineError
from modules.sparring.maia_settings import load_maia_settings
from modules.sparring.moves import current_fen, next_ply, played_uci
from modules.sparring.sessions import _now, get_owned_session
from modules.sparring.simulated_adapter import SimulatedHumanMoveModel
from modules.sparring.types import PositionContext, SamplingConfig

PAUSE_MAIA_ERROR = "maia_error"
PAUSE_MAIA_TIMEOUT = "maia_timeout"


def _wait(seconds: float) -> None:
    time.sleep(seconds)


def get_sparring_model():
    provider = (os.environ.get("MAIA_PROVIDER") or "maia3").strip().lower()
    if provider == "simulated":
        return SimulatedHumanMoveModel()
    from modules.sparring.maia_adapter import MaiaHumanMoveModel

    return MaiaHumanMoveModel()


def _snapshot(row: SparringSession) -> dict:
    return dict(row.model_config_snapshot or {})


def _bot_to_move(row: SparringSession) -> bool:
    board = chess.Board(current_fen(row))
    human_is_white = row.human_color == "white"
    bot_is_white = not human_is_white
    return board.turn == (chess.WHITE if bot_is_white else chess.BLACK)


def _pause(db: Session, row: SparringSession, reason: str) -> SparringSession:
    snapshot = _snapshot(row)
    snapshot["pause_reason"] = reason
    row.model_config_snapshot = snapshot
    row.status = SESSION_STATUS_PAUSED
    row.updated_at = _now()
    db.commit()
    db.refresh(row)
    return row


def maybe_play_bot_turn(
    db: Session,
    session_id: str,
    owner_user_id: int,
    *,
    model=None,
    timeout_sec: float | None = None,
) -> SparringSession:
    row = get_owned_session(db, session_id, owner_user_id)
    if row.status != SESSION_STATUS_ACTIVE:
        return row
    from modules.sparring.finish import complete_turn_clock, remaining_ms, settle_if_over, settle_timeout

    row = settle_timeout(db, row)
    row = settle_if_over(db, row)
    if row.status != SESSION_STATUS_ACTIVE:
        return row
    if not _bot_to_move(row):
        return row

    board = chess.Board(current_fen(row))
    if board.is_game_over():
        return settle_if_over(db, row)
    clock = remaining_ms(row)
    bot_budget_ms = None
    if clock is not None:
        side = "white_ms" if board.turn == chess.WHITE else "black_ms"
        bot_budget_ms = int(clock[side])
        if bot_budget_ms <= 0:
            return settle_timeout(db, row)

    snapshot = _snapshot(row)
    bot_elo = int(snapshot.get("bot_elo") or 1500)
    human_elo = int(snapshot.get("human_elo") or 1500)
    history = tuple(list(row.prior_moves or []) + played_uci(row))
    context = PositionContext(
        fen=row.initial_fen,
        uci_history=history,
        history_complete=bool(row.history_complete),
    )
    engine = model or get_sparring_model()
    limit = timeout_sec
    if limit is None:
        try:
            limit = float(load_maia_settings().move_timeout_sec)
        except ValueError:
            limit = 60.0

    started = time.perf_counter()
    try:
        prediction = engine.predict(
            context,
            self_rating=bot_elo,
            opponent_rating=human_elo,
        )
        legal = frozenset(move.uci() for move in board.legal_moves)
        chosen = engine.choose_move(prediction, SamplingConfig(mode="best"), legal)
    except (MaiaEngineError, IllegalBotMoveError, ValueError, OSError, NotImplementedError, RuntimeError):
        return _pause(db, row, PAUSE_MAIA_ERROR)

    elapsed_ms = (time.perf_counter() - started) * 1000.0
    latency_ms = float(elapsed_ms if prediction.latency_ms is None else prediction.latency_ms)
    if elapsed_ms > limit * 1000.0 or latency_ms > limit * 1000.0:
        return _pause(db, row, PAUSE_MAIA_TIMEOUT)
    if bot_budget_ms is not None and elapsed_ms > bot_budget_ms:
        return settle_timeout(db, row)

    if chosen not in legal:
        return _pause(db, row, PAUSE_MAIA_ERROR)

    played = chess.Move.from_uci(chosen)
    board.push(played)
    now = _now()
    prediction_row = SparringModelPrediction(
        id=str(uuid.uuid4()),
        session_id=row.id,
        model_name=prediction.model_name,
        model_version=prediction.model_version,
        rating_inputs={"self_rating": bot_elo, "opponent_rating": human_elo},
        policy=prediction.policy,
        policy_coverage=prediction.policy_coverage,
        sampling={"mode": "best"},
        chosen_move=chosen,
        latency_ms=latency_ms,
    )
    ply = next_ply(row)
    move_row = SparringMove(
        id=str(uuid.uuid4()),
        session_id=row.id,
        ply=ply,
        uci=chosen,
        actor=MOVE_ACTOR_BOT,
        resulting_fen=board.fen(),
        elapsed_ms=int(round(latency_ms)),
        request_id=f"bot-{ply}",
        prediction_id=prediction_row.id,
        created_at=now,
    )
    db.add(prediction_row)
    db.add(move_row)
    row.updated_at = now
    from modules.sparring.outbox import enqueue_move_committed
    from modules.sparring.think_time import presentation_delay_ms

    enqueue_move_committed(db, row, move_row)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        return get_owned_session(db, session_id, owner_user_id)
    db.refresh(row)
    delay_ms = presentation_delay_ms((row.model_config_snapshot or {}).get("think_time"), latency_ms)
    if delay_ms > 0:
        _wait(delay_ms / 1000.0)
    presented_at = _now()
    if complete_turn_clock(row, now=now):
        db.commit()
        return settle_timeout(db, row)
    clock = (row.model_config_snapshot or {}).get("clock")
    if clock is not None:
        snapshot = _snapshot(row)
        clock = dict(snapshot.get("clock") or {})
        clock["turn_started_at"] = presented_at.isoformat()
        snapshot["clock"] = clock
        row.model_config_snapshot = snapshot
    meta = {
        "model_latency_ms": round(latency_ms, 2),
        "display_delay_ms": delay_ms,
        "uci": chosen,
    }
    db.commit()
    db.refresh(row)
    row = settle_if_over(db, row)
    row.display_meta = meta
    return row
