"""SPAR-05 — jugadas con expected_ply y request_id."""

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

from models.outbox_models import OutboxEvent  # noqa: E402
from models.sparring_models import SparringModelPrediction, SparringMove, SparringSession  # noqa: E402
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


def _active_white(db):
    created = post_sparring_session(
        SparringSessionCreate(human_color="white"),
        _request(7),
        db,
    )
    return post_sparring_session_start(created["id"], _request(7), db)


def test_human_move_advances_fen(db):
    started = _active_white(db)
    played = post_sparring_session_move(
        started["id"],
        SparringMoveCreate(uci="e2e4", expected_ply=1, request_id="req-1"),
        _request(7),
        db,
    )
    assert played["moves"][0]["uci"] == "e2e4"
    assert played["moves"][0]["actor"] == "human"
    assert played["moves"][1]["actor"] == "bot"
    assert len(played["moves"]) == 2
    read = get_sparring_session(started["id"], _request(7), db)
    assert read["current_fen"] == played["current_fen"]
    assert read["current_fen"] != chess.STARTING_FEN


def test_same_request_id_is_idempotent(db):
    started = _active_white(db)
    body = SparringMoveCreate(uci="e2e4", expected_ply=1, request_id="req-1")
    first = post_sparring_session_move(started["id"], body, _request(7), db)
    second = post_sparring_session_move(started["id"], body, _request(7), db)
    assert second["last_move"]["id"] == first["last_move"]["id"]
    assert len(second["moves"]) == 2


def test_same_request_id_with_other_move_conflicts(db):
    started = _active_white(db)
    post_sparring_session_move(
        started["id"],
        SparringMoveCreate(uci="e2e4", expected_ply=1, request_id="req-1"),
        _request(7),
        db,
    )
    with pytest.raises(HTTPException) as caught:
        post_sparring_session_move(
            started["id"],
            SparringMoveCreate(uci="d2d4", expected_ply=1, request_id="req-1"),
            _request(7),
            db,
        )
    assert caught.value.status_code == 409
    read = get_sparring_session(started["id"], _request(7), db)
    assert len(read["moves"]) == 2
    assert read["moves"][0]["uci"] == "e2e4"


def test_late_expected_ply_does_not_add_move(db):
    started = _active_white(db)
    post_sparring_session_move(
        started["id"],
        SparringMoveCreate(uci="e2e4", expected_ply=1, request_id="req-1"),
        _request(7),
        db,
    )
    with pytest.raises(HTTPException) as caught:
        post_sparring_session_move(
            started["id"],
            SparringMoveCreate(uci="e2e4", expected_ply=1, request_id="req-late"),
            _request(7),
            db,
        )
    assert caught.value.status_code == 409
    read = get_sparring_session(started["id"], _request(7), db)
    assert len(read["moves"]) == 2


def test_illegal_move_is_rejected(db):
    started = _active_white(db)
    with pytest.raises(HTTPException) as caught:
        post_sparring_session_move(
            started["id"],
            SparringMoveCreate(uci="e2e5", expected_ply=1, request_id="req-bad"),
            _request(7),
            db,
        )
    assert caught.value.status_code == 422


def test_created_session_cannot_move(db):
    created = post_sparring_session(
        SparringSessionCreate(human_color="white"),
        _request(7),
        db,
    )
    with pytest.raises(HTTPException) as caught:
        post_sparring_session_move(
            created["id"],
            SparringMoveCreate(uci="e2e4", expected_ply=1, request_id="req-1"),
            _request(7),
            db,
        )
    assert caught.value.status_code == 409


def test_black_human_cannot_move_first(db):
    created = post_sparring_session(
        SparringSessionCreate(human_color="black"),
        _request(7),
        db,
    )
    started = post_sparring_session_start(created["id"], _request(7), db)
    assert started["moves"][0]["actor"] == "bot"
    with pytest.raises(HTTPException) as caught:
        post_sparring_session_move(
            started["id"],
            SparringMoveCreate(uci="e7e5", expected_ply=1, request_id="req-1"),
            _request(7),
            db,
        )
    assert caught.value.status_code == 409


def test_other_user_cannot_move(db):
    started = _active_white(db)
    with pytest.raises(HTTPException) as caught:
        post_sparring_session_move(
            started["id"],
            SparringMoveCreate(uci="e2e4", expected_ply=1, request_id="req-1"),
            _request(8),
            db,
        )
    assert caught.value.status_code == 404
