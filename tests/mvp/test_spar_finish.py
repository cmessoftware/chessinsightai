"""SPAR-07 — cierre, abandono, mate y reloj."""

from __future__ import annotations

import sys
import time
from pathlib import Path
from types import SimpleNamespace

import pytest
from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "src"
API = SRC / "api"
for path in (str(SRC), str(API)):
    if path not in sys.path:
        sys.path.insert(0, path)

from models.outbox_models import OutboxEvent
from models.sparring_models import (  # noqa: E402
    SparringModelPrediction,
    SparringMove,
    SparringSession,
)
from modules.sparring.simulated_adapter import SimulatedHumanMoveModel  # noqa: E402
from routers.sparring import (  # noqa: E402
    SparringFinishCreate,
    SparringMoveCreate,
    SparringSessionCreate,
    get_sparring_session,
    post_sparring_session,
    post_sparring_session_finish,
    post_sparring_session_move,
    post_sparring_session_start,
)

MATE_IN_ONE = "7k/5Q2/6K1/8/8/8/8/8 w - - 0 1"


@pytest.fixture
def db():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    SparringSession.__table__.create(engine)
    SparringModelPrediction.__table__.create(engine)
    SparringMove.__table__.create(engine)
    OutboxEvent.__table__.create(engine)
    session = sessionmaker(bind=engine)()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture(autouse=True)
def _simulated_maia(monkeypatch):
    monkeypatch.setattr(
        "modules.sparring.bot_turn.get_sparring_model",
        lambda: SimulatedHumanMoveModel(),
    )


def _request(user_id: int | None):
    state = SimpleNamespace()
    if user_id is not None:
        state.user = {"user_id": user_id}
    return SimpleNamespace(state=state)


def _start(db, **kwargs):
    created = post_sparring_session(
        SparringSessionCreate(human_color="white", **kwargs),
        _request(7),
        db,
    )
    return post_sparring_session_start(created["id"], _request(7), db)


def test_resign_finishes_with_human_loss(db):
    started = _start(db)
    finished = post_sparring_session_finish(
        started["id"],
        _request(7),
        db,
        SparringFinishCreate(reason="resign"),
    )
    assert finished["status"] == "finished"
    assert finished["result"] == "0-1"
    assert finished["termination_reason"] == "resignation"
    again = post_sparring_session_finish(
        started["id"],
        _request(7),
        db,
        SparringFinishCreate(reason="resign"),
    )
    assert again["finished_at"] == finished["finished_at"]


def test_abandon_cancels_session(db):
    started = _start(db)
    finished = post_sparring_session_finish(
        started["id"],
        _request(7),
        db,
        SparringFinishCreate(reason="abandon"),
    )
    assert finished["status"] == "cancelled"
    assert finished["termination_reason"] == "abandon"
    assert finished["result"] == "0-1"


def test_checkmate_finishes_session(db):
    started = _start(db, initial_fen=MATE_IN_ONE)
    played = post_sparring_session_move(
        started["id"],
        SparringMoveCreate(uci="f7f8", expected_ply=1, request_id="mate-1"),
        _request(7),
        db,
    )
    assert played["status"] == "finished"
    assert played["result"] == "1-0"
    assert played["termination_reason"] == "checkmate"
    assert played["moves"][-1]["actor"] == "human"


def test_clock_timeout_finishes_on_read(db):
    started = _start(db, time_control={"initial_ms": 40, "increment_ms": 0})
    assert started["clock"]["white_ms"] == 40
    time.sleep(0.08)
    read = get_sparring_session(started["id"], _request(7), db)
    assert read["status"] == "finished"
    assert read["termination_reason"] == "timeout"
    assert read["result"] == "0-1"


def test_move_after_timeout_is_rejected(db):
    started = _start(db, time_control={"initial_ms": 40, "increment_ms": 0})
    time.sleep(0.08)
    with pytest.raises(HTTPException) as caught:
        post_sparring_session_move(
            started["id"],
            SparringMoveCreate(uci="e2e4", expected_ply=1, request_id="late-clock"),
            _request(7),
            db,
        )
    assert caught.value.status_code == 409
    read = get_sparring_session(started["id"], _request(7), db)
    assert read["status"] == "finished"
    assert read["moves"] == []


def test_other_user_cannot_finish(db):
    started = _start(db)
    with pytest.raises(HTTPException) as caught:
        post_sparring_session_finish(
            started["id"],
            _request(8),
            db,
            SparringFinishCreate(reason="resign"),
        )
    assert caught.value.status_code == 404
