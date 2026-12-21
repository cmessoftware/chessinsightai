"""SPAR-06 — turno del bot, latencia y pausa si falla Maia."""

from __future__ import annotations

import sys
import time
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

from models.outbox_models import OutboxEvent
from models.sparring_models import (  # noqa: E402
    SparringModelPrediction,
    SparringMove,
    SparringSession,
)
from modules.sparring.bot_turn import maybe_play_bot_turn  # noqa: E402
from modules.sparring.maia_adapter import MaiaEngineError  # noqa: E402
from modules.sparring.sessions import start_session  # noqa: E402
from modules.sparring.simulated_adapter import SimulatedHumanMoveModel  # noqa: E402
from routers.sparring import (  # noqa: E402
    SparringMoveCreate,
    SparringSessionCreate,
    get_sparring_session,
    post_sparring_session,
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


class _FailingModel:
    def predict(self, position, *, self_rating, opponent_rating):
        raise MaiaEngineError("maia caida")

    def choose_move(self, prediction, sampling, legal_moves):
        raise AssertionError("no debe elegir jugada")


class _SlowModel(SimulatedHumanMoveModel):
    def predict(self, position, *, self_rating, opponent_rating):
        time.sleep(0.05)
        prediction = super().predict(
            position, self_rating=self_rating, opponent_rating=opponent_rating
        )
        return prediction


def test_bot_replies_after_human_move_and_stores_latency(db):
    created = post_sparring_session(
        SparringSessionCreate(human_color="white"),
        _request(7),
        db,
    )
    started = post_sparring_session_start(created["id"], _request(7), db)
    played = post_sparring_session_move(
        started["id"],
        SparringMoveCreate(uci="e2e4", expected_ply=1, request_id="req-1"),
        _request(7),
        db,
    )
    assert played["status"] == "active"
    assert [move["actor"] for move in played["moves"]] == ["human", "bot"]
    stored = db.query(SparringModelPrediction).one()
    assert stored.chosen_move == played["moves"][1]["uci"]
    assert stored.latency_ms is not None
    bot_move = db.query(SparringMove).filter(SparringMove.actor == "bot").one()
    assert bot_move.prediction_id == stored.id


def test_black_human_gets_bot_opening_move(db):
    created = post_sparring_session(
        SparringSessionCreate(human_color="black"),
        _request(7),
        db,
    )
    started = post_sparring_session_start(created["id"], _request(7), db)
    assert started["status"] == "active"
    assert len(started["moves"]) == 1
    assert started["moves"][0]["actor"] == "bot"
    assert started["moves"][0]["ply"] == 1


def test_maia_failure_pauses_without_bot_move(db, monkeypatch):
    monkeypatch.setattr(
        "modules.sparring.bot_turn.get_sparring_model",
        lambda: _FailingModel(),
    )
    created = post_sparring_session(
        SparringSessionCreate(human_color="white"),
        _request(7),
        db,
    )
    started = post_sparring_session_start(created["id"], _request(7), db)
    played = post_sparring_session_move(
        started["id"],
        SparringMoveCreate(uci="e2e4", expected_ply=1, request_id="req-1"),
        _request(7),
        db,
    )
    assert played["status"] == "paused"
    assert played["pause_reason"] == "maia_error"
    assert [move["actor"] for move in played["moves"]] == ["human"]
    assert db.query(SparringModelPrediction).count() == 0


def test_maia_timeout_pauses_without_bot_move(db):
    created = post_sparring_session(
        SparringSessionCreate(human_color="black"),
        _request(7),
        db,
    )
    start_session(db, created["id"], 7)
    paused = maybe_play_bot_turn(
        db,
        created["id"],
        7,
        model=_SlowModel(),
        timeout_sec=0.01,
    )
    assert paused.status == "paused"
    assert paused.model_config_snapshot["pause_reason"] == "maia_timeout"
    read = get_sparring_session(created["id"], _request(7), db)
    assert read["moves"] == []


def test_resume_retries_bot_turn(db, monkeypatch):
    monkeypatch.setattr(
        "modules.sparring.bot_turn.get_sparring_model",
        lambda: _FailingModel(),
    )
    created = post_sparring_session(
        SparringSessionCreate(human_color="black"),
        _request(7),
        db,
    )
    paused = post_sparring_session_start(created["id"], _request(7), db)
    assert paused["status"] == "paused"
    monkeypatch.setattr(
        "modules.sparring.bot_turn.get_sparring_model",
        lambda: SimulatedHumanMoveModel(),
    )
    resumed = post_sparring_session_start(created["id"], _request(7), db)
    assert resumed["status"] == "active"
    assert resumed["pause_reason"] is None
    assert resumed["moves"][0]["actor"] == "bot"
