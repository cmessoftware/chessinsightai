"""SPAR-22 — la sesión guarda el tiempo de respuesta de Maia."""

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

from models.sparring_models import SparringMove, SparringSession  # noqa: E402
from routers.sparring import SparringSessionCreate, post_sparring_session  # noqa: E402


@pytest.fixture
def db():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    SparringSession.__table__.create(engine)
    SparringMove.__table__.create(engine)
    session = sessionmaker(bind=engine)()
    try:
        yield session
    finally:
        session.close()


def _request(user_id: int):
    return SimpleNamespace(state=SimpleNamespace(user={"user_id": user_id}))


def test_default_think_time_is_normal(db):
    created = post_sparring_session(
        SparringSessionCreate(human_color="white"),
        _request(7),
        db,
    )
    assert created["think_time"] == {
        "preset": "normal",
        "mode": "random_ms",
        "min_ms": 1800,
        "max_ms": 4000,
    }


def test_slow_preset_and_explicit_range_are_stored(db):
    slow = post_sparring_session(
        SparringSessionCreate(human_color="black", think_time="slow"),
        _request(7),
        db,
    )
    assert slow["think_time"]["preset"] == "slow"
    assert slow["think_time"]["min_ms"] == 3500
    custom = post_sparring_session(
        SparringSessionCreate(
            human_color="white",
            think_time={"mode": "fixed_ms", "min_ms": 2200},
        ),
        _request(7),
        db,
    )
    assert custom["think_time"] == {
        "preset": None,
        "mode": "fixed_ms",
        "min_ms": 2200,
        "max_ms": 2200,
    }


def test_invalid_think_time_is_rejected(db):
    with pytest.raises(HTTPException) as blocked:
        post_sparring_session(
            SparringSessionCreate(
                human_color="white",
                think_time={"mode": "random_ms", "min_ms": 4000, "max_ms": 1000},
            ),
            _request(7),
            db,
        )
    assert blocked.value.status_code == 422
