"""SPAR-04 — crear, leer y activar una sesión de sparring."""

from __future__ import annotations

import sys
from pathlib import Path
from types import SimpleNamespace

import chess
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
    SESSION_STATUS_FINISHED,
    SparringModelPrediction,
    SparringMove,
    SparringSession,
)
from modules.sparring.simulated_adapter import SimulatedHumanMoveModel  # noqa: E402
from routers.sparring import (  # noqa: E402
    SparringSessionCreate,
    get_sparring_session,
    post_sparring_session,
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


def test_create_session_starts_created(db):
    body = post_sparring_session(
        SparringSessionCreate(human_color="white", bot_elo=1500),
        _request(7),
        db,
    )
    assert body["status"] == "created"
    assert body["owner_user_id"] == 7
    assert body["current_fen"] == chess.STARTING_FEN
    assert body["model_config_snapshot"]["bot_elo"] == 1500


def test_create_session_accepts_maia_net_1600(db):
    body = post_sparring_session(
        SparringSessionCreate(human_color="white", bot_elo=1600, human_elo=1500),
        _request(7),
        db,
    )
    assert body["model_config_snapshot"]["bot_elo"] == 1600
    assert body["model_config_snapshot"]["human_elo"] == 1500


def test_start_moves_created_to_active(db):
    created = post_sparring_session(
        SparringSessionCreate(human_color="black"),
        _request(7),
        db,
    )
    started = post_sparring_session_start(created["id"], _request(7), db)
    assert started["status"] == "active"
    assert started["started_at"]
    again = get_sparring_session(created["id"], _request(7), db)
    assert again["status"] == "active"


def test_other_user_cannot_read_session(db):
    created = post_sparring_session(
        SparringSessionCreate(human_color="white"),
        _request(7),
        db,
    )
    with pytest.raises(HTTPException) as caught:
        get_sparring_session(created["id"], _request(8), db)
    assert caught.value.status_code == 404


def test_finished_session_cannot_start(db):
    created = post_sparring_session(
        SparringSessionCreate(human_color="white"),
        _request(7),
        db,
    )
    row = db.get(SparringSession, created["id"])
    row.status = SESSION_STATUS_FINISHED
    db.commit()
    with pytest.raises(HTTPException) as caught:
        post_sparring_session_start(created["id"], _request(7), db)
    assert caught.value.status_code == 409
    read = get_sparring_session(created["id"], _request(7), db)
    assert read["status"] == "finished"


def test_invalid_fen_is_rejected(db):
    with pytest.raises(HTTPException) as caught:
        post_sparring_session(
            SparringSessionCreate(human_color="white", initial_fen="no-es-fen"),
            _request(7),
            db,
        )
    assert caught.value.status_code == 422


def test_missing_auth_is_rejected(db):
    with pytest.raises(HTTPException) as caught:
        post_sparring_session(
            SparringSessionCreate(human_color="white"),
            _request(None),
            db,
        )
    assert caught.value.status_code == 401
