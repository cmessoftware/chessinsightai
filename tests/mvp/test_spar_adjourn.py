"""SPAR-27 — suspender partidas sin ritmo y retomarlas."""

from __future__ import annotations

import sys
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
    SparringMoveCreate,
    SparringSessionCreate,
    get_sparring_sessions,
    post_sparring_session,
    post_sparring_session_adjourn,
    post_sparring_session_move,
    post_sparring_session_start,
)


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


def test_untimed_adjourn_pauses_and_resume_restores_play(db):
    started = _start(db)
    adjourned = post_sparring_session_adjourn(started["id"], _request(7), db)
    assert adjourned["status"] == "paused"
    assert adjourned["pause_reason"] == "adjourn"
    assert adjourned["result"] is None
    assert adjourned["finished_at"] is None
    again = post_sparring_session_adjourn(started["id"], _request(7), db)
    assert again["status"] == "paused"
    with pytest.raises(HTTPException) as blocked:
        post_sparring_session_move(
            started["id"],
            SparringMoveCreate(uci="e2e4", expected_ply=1, request_id="adjourn-move"),
            _request(7),
            db,
        )
    assert blocked.value.status_code == 409
    listed = get_sparring_sessions(_request(7), db)
    assert [item["id"] for item in listed["items"]] == [started["id"]]
    resumed = post_sparring_session_start(started["id"], _request(7), db)
    assert resumed["status"] == "active"
    assert resumed["pause_reason"] is None
    empty = get_sparring_sessions(_request(7), db)
    assert empty["items"] == []


def test_timed_game_cannot_adjourn(db):
    started = _start(db, time_control={"initial_ms": 60000, "increment_ms": 0})
    with pytest.raises(HTTPException) as blocked:
        post_sparring_session_adjourn(started["id"], _request(7), db)
    assert blocked.value.status_code == 422
    assert started["status"] == "active"
