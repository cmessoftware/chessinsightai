"""SPAR-14 — modos conversión, resistencia y plan versionado."""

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
    post_sparring_session,
    post_sparring_session_analysis,
    post_sparring_session_finish,
    post_sparring_session_move,
    post_sparring_session_start,
)

CUSTOM_FEN = "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2"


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


def test_conversion_requires_a_starting_position(db):
    with pytest.raises(HTTPException) as caught:
        post_sparring_session(
            SparringSessionCreate(human_color="white", mode="conversion"),
            _request(7),
            db,
        )
    assert caught.value.status_code == 422


def test_plan_mode_requires_version_id(db):
    with pytest.raises(HTTPException) as caught:
        post_sparring_session(
            SparringSessionCreate(human_color="white", mode="plan"),
            _request(7),
            db,
        )
    assert caught.value.status_code == 422


def test_plan_mode_keeps_version_id(db):
    body = post_sparring_session(
        SparringSessionCreate(
            human_color="white",
            mode="plan",
            plan_version_id="plan-14",
        ),
        _request(7),
        db,
    )
    assert body["mode"] == "plan"
    assert body["plan_version_id"] == "plan-14"
    assert body["model_config_snapshot"]["plan_version_id"] == "plan-14"


def _finished_conversion(db):
    created = post_sparring_session(
        SparringSessionCreate(
            human_color="white",
            bot_elo=1600,
            mode="conversion",
            initial_fen=CUSTOM_FEN,
        ),
        _request(7),
        db,
    )
    started = post_sparring_session_start(created["id"], _request(7), db)
    moved = post_sparring_session_move(
        started["id"],
        SparringMoveCreate(uci="g1f3", expected_ply=1, request_id="c1"),
        _request(7),
        db,
    )
    return post_sparring_session_finish(
        moved["id"],
        _request(7),
        db,
        SparringFinishCreate(reason="resign"),
    )


def test_conversion_analysis_splits_human_and_rival(db):
    finished = _finished_conversion(db)
    first = post_sparring_session_analysis(
        finished["id"],
        _request(7),
        BackgroundTasks(),
        db,
    )
    second = post_sparring_session_analysis(
        finished["id"],
        _request(7),
        BackgroundTasks(),
        db,
    )
    assert first["mode"] == "conversion"
    assert first["review"]["separate_sides"] is True
    assert first["review"]["result_certifies_execution"] is False
    assert first["job_id"]
    assert first["rival_job_id"]
    assert first["job_id"] != first["rival_job_id"]
    assert first["coach_game_id"] != first["rival_coach_game_id"]
    assert second["job_id"] == first["job_id"]
    assert second["rival_job_id"] == first["rival_job_id"]
    human = db.get(CoachGame, first["coach_game_id"])
    rival = db.get(CoachGame, first["rival_coach_game_id"])
    assert human.player_username == "Alumno"
    assert rival.player_username == "Maia 1600"
    assert rival.import_provenance["review_side"] == "rival"
