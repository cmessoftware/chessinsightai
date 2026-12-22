"""SPAR-11 — outbox versionado e idempotente."""

from __future__ import annotations

import sys
from pathlib import Path
from types import SimpleNamespace

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "src"
API = SRC / "api"
for path in (str(SRC), str(API)):
    if path not in sys.path:
        sys.path.insert(0, path)

from models.outbox_models import OutboxEvent  # noqa: E402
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
    get_sparring_session_events,
    post_sparring_session,
    post_sparring_session_finish,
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


def test_session_emits_started_moves_and_finished_once(db):
    created = post_sparring_session(
        SparringSessionCreate(human_color="white", bot_elo=1600),
        _request(7),
        db,
    )
    started = post_sparring_session_start(created["id"], _request(7), db)
    post_sparring_session_start(created["id"], _request(7), db)
    post_sparring_session_move(
        started["id"],
        SparringMoveCreate(uci="e2e4", expected_ply=1, request_id="same"),
        _request(7),
        db,
    )
    post_sparring_session_move(
        started["id"],
        SparringMoveCreate(uci="e2e4", expected_ply=1, request_id="same"),
        _request(7),
        db,
    )
    post_sparring_session_finish(
        started["id"],
        _request(7),
        db,
        SparringFinishCreate(reason="resign"),
    )
    post_sparring_session_finish(
        started["id"],
        _request(7),
        db,
        SparringFinishCreate(reason="resign"),
    )
    payload = get_sparring_session_events(started["id"], _request(7), db)
    types = [item["event_type"] for item in payload["events"]]
    assert types == [
        "sparring.session_started",
        "sparring.move_committed",
        "sparring.move_committed",
        "sparring.session_finished",
    ]
    assert payload["events"][0]["schema_version"] == 1
    assert payload["events"][0]["actor_user_id"] == 7
    assert payload["events"][0]["source_id"] == started["id"]
    assert payload["events"][1]["payload"]["uci"] == "e2e4"
    assert payload["events"][1]["payload"]["actor"] == "human"
    assert payload["events"][2]["payload"]["actor"] == "bot"
    assert payload["events"][3]["payload"]["status"] == "finished"
