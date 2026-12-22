"""SPAR-23 — Maia espera el tiempo configurado antes de mostrar la jugada."""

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
from modules.sparring.maia_adapter import MaiaEngineError  # noqa: E402
from modules.sparring.simulated_adapter import SimulatedHumanMoveModel  # noqa: E402
from modules.sparring.think_time import presentation_delay_ms  # noqa: E402
from routers.sparring import (  # noqa: E402
    SparringMoveCreate,
    SparringSessionCreate,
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


def _request():
    return SimpleNamespace(state=SimpleNamespace(user={"user_id": 7}))


def test_presentation_delay_uses_configured_range_and_skips_instant():
    assert presentation_delay_ms({"mode": "instant", "min_ms": 0, "max_ms": 0}, 40) == 0
    assert presentation_delay_ms({"mode": "fixed_ms", "min_ms": 2000, "max_ms": 2000}, 250) == 1750
    assert presentation_delay_ms({"mode": "fixed_ms", "min_ms": 200, "max_ms": 200}, 900) == 0


def test_display_delay_waits_before_returning_the_move(db, monkeypatch):
    slept = []
    monkeypatch.setattr("modules.sparring.bot_turn._wait", lambda seconds: slept.append(seconds))
    created = post_sparring_session(
        SparringSessionCreate(
            human_color="white",
            think_time={"mode": "fixed_ms", "min_ms": 250},
        ),
        _request(),
        db,
    )
    started = post_sparring_session_start(created["id"], _request(), db)
    played = post_sparring_session_move(
        started["id"],
        SparringMoveCreate(uci="e2e4", expected_ply=1, request_id="delay-1"),
        _request(),
        db,
    )
    assert played["moves"][-1]["actor"] == "bot"
    assert played["display_delay_ms"] == 250
    assert slept == [0.25]
    assert played["model_latency_ms"] == 0


def test_display_delay_maia_error_does_not_wait(db, monkeypatch):
    slept = []
    monkeypatch.setattr("modules.sparring.bot_turn._wait", lambda seconds: slept.append(seconds))

    class Broken:
        def predict(self, *_args, **_kwargs):
            raise MaiaEngineError("maia down")

        def choose_move(self, *_args, **_kwargs):
            raise AssertionError("no move")

    monkeypatch.setattr("modules.sparring.bot_turn.get_sparring_model", lambda: Broken())
    created = post_sparring_session(
        SparringSessionCreate(human_color="white", think_time="slow"),
        _request(),
        db,
    )
    started = post_sparring_session_start(created["id"], _request(), db)
    paused = post_sparring_session_move(
        started["id"],
        SparringMoveCreate(uci="e2e4", expected_ply=1, request_id="delay-error"),
        _request(),
        db,
    )
    assert paused["status"] == "paused"
    assert slept == []
