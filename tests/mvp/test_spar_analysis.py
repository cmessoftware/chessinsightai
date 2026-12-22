"""SPAR-09 — análisis Stockfish posterior, idempotente y con procedencia sparring."""

from __future__ import annotations

import sys
from pathlib import Path
from types import SimpleNamespace

import pytest
from fastapi import BackgroundTasks, HTTPException
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "src"
API = SRC / "api"
for path in (str(SRC), str(API)):
    if path not in sys.path:
        sys.path.insert(0, path)

from models.database_models import Games  # noqa: E402
from models.module07_models import (  # noqa: E402
    CoachGame,
    Module07AnalysisJob,
    Module07DecisionPoint,
)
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
    get_sparring_session_analysis,
    post_sparring_session,
    post_sparring_session_analysis,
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

    @event.listens_for(engine, "connect")
    def _sqlite_btrim(dbapi_conn, _record):
        dbapi_conn.create_function("btrim", 1, lambda value: (value or "").strip())

    SparringSession.__table__.create(engine)
    SparringModelPrediction.__table__.create(engine)
    SparringMove.__table__.create(engine)
    OutboxEvent.__table__.create(engine)
    Games.__table__.create(engine)
    Module07AnalysisJob.__table__.create(engine)
    CoachGame.__table__.create(engine)
    Module07DecisionPoint.__table__.create(engine)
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


def _finished_game(db):
    created = post_sparring_session(
        SparringSessionCreate(human_color="white", bot_elo=1600),
        _request(7),
        db,
    )
    started = post_sparring_session_start(created["id"], _request(7), db)
    post_sparring_session_move(
        started["id"],
        SparringMoveCreate(uci="e2e4", expected_ply=1, request_id="a1"),
        _request(7),
        db,
    )
    return post_sparring_session_finish(
        started["id"],
        _request(7),
        db,
        SparringFinishCreate(reason="resign"),
    )


def test_analysis_requires_finished_session(db):
    created = post_sparring_session(
        SparringSessionCreate(human_color="white"),
        _request(7),
        db,
    )
    with pytest.raises(HTTPException) as exc:
        post_sparring_session_analysis(
            created["id"],
            _request(7),
            BackgroundTasks(),
            db,
        )
    assert exc.value.status_code == 409


def test_analysis_is_idempotent_and_marks_sparring_source(db):
    finished = _finished_game(db)
    tasks = BackgroundTasks()
    first = post_sparring_session_analysis(finished["id"], _request(7), tasks, db)
    second = post_sparring_session_analysis(
        finished["id"],
        _request(7),
        BackgroundTasks(),
        db,
    )
    assert first["source"] == "sparring"
    assert first["job_id"]
    assert first["coach_game_id"]
    assert first["stockfish_depth"] == 8
    assert second["job_id"] == first["job_id"]
    assert second["coach_game_id"] == first["coach_game_id"]
    game = db.get(CoachGame, first["coach_game_id"])
    assert game is not None
    assert game.source == "sparring"
    assert game.import_provenance["sparring_session_id"] == finished["id"]
    assert game.player_username == "Alumno"
    fetched = get_sparring_session_analysis(finished["id"], _request(7), db)
    assert fetched["job_id"] == first["job_id"]
    assert fetched["source"] == "sparring"


def test_other_user_cannot_read_analysis(db):
    finished = _finished_game(db)
    post_sparring_session_analysis(
        finished["id"],
        _request(7),
        BackgroundTasks(),
        db,
    )
    with pytest.raises(HTTPException) as exc:
        get_sparring_session_analysis(finished["id"], _request(8), db)
    assert exc.value.status_code == 404
