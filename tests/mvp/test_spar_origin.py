"""SPAR-13 — continuar desde FEN, PGN o ejercicio en una sesión nueva."""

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
from models.sparring_models import (  # noqa: E402
    SparringModelPrediction,
    SparringMove,
    SparringSession,
)
from routers.sparring import SparringSessionCreate, post_sparring_session  # noqa: E402

PGN = """
[Event "Origen"]
[Result "*"]

1. e4 e5 2. Nf3 *
"""

CUSTOM_FEN = "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2"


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


def _request(user_id: int | None):
    state = SimpleNamespace()
    if user_id is not None:
        state.user = {"user_id": user_id}
    return SimpleNamespace(state=state)


def test_start_session_keeps_origin_start(db):
    body = post_sparring_session(
        SparringSessionCreate(human_color="white"),
        _request(7),
        db,
    )
    assert body["origin"]["kind"] == "start"
    assert body["history_complete"] is True
    assert body["current_fen"] == chess.STARTING_FEN


def test_fen_only_marks_incomplete_history(db):
    body = post_sparring_session(
        SparringSessionCreate(human_color="white", initial_fen=CUSTOM_FEN),
        _request(7),
        db,
    )
    assert body["origin"]["kind"] == "fen"
    assert body["history_complete"] is False
    assert body["initial_fen"] == CUSTOM_FEN
    assert body["prior_moves"] == []
    assert body["current_fen"] == CUSTOM_FEN


def test_pgn_creates_new_session_with_prior_moves(db):
    first = post_sparring_session(
        SparringSessionCreate(human_color="white", pgn=PGN, pgn_ply=2),
        _request(7),
        db,
    )
    second = post_sparring_session(
        SparringSessionCreate(human_color="white", pgn=PGN, pgn_ply=2),
        _request(7),
        db,
    )
    assert first["id"] != second["id"]
    assert first["origin"]["kind"] == "pgn"
    assert first["origin"]["pgn_ply"] == 2
    assert first["prior_moves"] == ["e2e4", "e7e5"]
    assert first["history_complete"] is True
    assert first["current_fen"].startswith("rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR")


def test_exercise_origin_keeps_version_id(db):
    body = post_sparring_session(
        SparringSessionCreate(
            human_color="black",
            initial_fen=CUSTOM_FEN,
            exercise_version_id="ex-13",
        ),
        _request(7),
        db,
    )
    assert body["origin"]["kind"] == "exercise"
    assert body["exercise_version_id"] == "ex-13"
    assert body["history_complete"] is False


def test_invalid_pgn_is_rejected(db):
    with pytest.raises(HTTPException) as caught:
        post_sparring_session(
            SparringSessionCreate(human_color="white", pgn="esto no es pgn"),
            _request(7),
            db,
        )
    assert caught.value.status_code == 422


def test_exercise_without_position_is_rejected(db):
    with pytest.raises(HTTPException) as caught:
        post_sparring_session(
            SparringSessionCreate(human_color="white", exercise_version_id="ex-13"),
            _request(7),
            db,
        )
    assert caught.value.status_code == 422
