"""FEAT-138: chapter order is stored on the study, not in the PGN."""

from __future__ import annotations

import sys
from pathlib import Path

import pytest
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "src"
SRC_API = SRC / "api"
for path in (SRC, SRC_API):
    if str(path) not in sys.path:
        sys.path.insert(0, str(path))

from models.database_models import Games  # noqa: E402
from models.module07_models import CoachGame, Module07AnalysisJob  # noqa: E402
from modules.module07.repository import (  # noqa: E402
    coach_study_for_game,
    reorder_coach_study_chapters,
)

PGN = """[Event "Estudio"]
[White "A"]
[Black "B"]
[Result "*"]
[StudyName "Grau"]
[ChapterName "{name}"]

1. e4 e5 *
"""


def _session():
    engine = create_engine("sqlite://")

    @event.listens_for(engine, "connect")
    def _sqlite_btrim(dbapi_conn, _record):
        dbapi_conn.create_function("btrim", 1, lambda value: (value or "").strip())

    Games.__table__.create(engine)
    CoachGame.__table__.create(engine)
    Module07AnalysisJob.__table__.create(engine)
    return sessionmaker(bind=engine)()


def _add_chapter(db, game_id: str, name: str, order: str) -> None:
    db.add(
        Games(
            game_id=f"master-{game_id}",
            pgn=PGN.format(name=name),
            white_player="A",
            black_player="B",
            result="*",
            corpus_type="personal",
            speed_class="unknown",
        )
    )
    db.add(
        CoachGame(
            id=game_id,
            master_game_id=f"master-{game_id}",
            owner_user_id=1,
            content_game_id=f"content-{game_id}",
            player_username="a",
            player_color="white",
            speed_class="unknown",
            corpus_type="personal",
            import_provenance={"study_order": order},
        )
    )


def test_reorder_changes_chapter_sequence_and_keeps_pgn():
    db = _session()
    _add_chapter(db, "uno", "Uno", "20260101T000000000000:0000")
    _add_chapter(db, "dos", "Dos", "20260101T000000000000:0001")
    _add_chapter(db, "tres", "Tres", "20260101T000000000000:0002")
    db.commit()

    reorder_coach_study_chapters(db, 1, "Grau", ["tres", "uno", "dos"])
    found = coach_study_for_game(db, 1, "uno")
    assert [row["game_id"] for row in found["study"]["chapters"]] == ["tres", "uno", "dos"]
    assert found["study"]["index"] == 1
    pgn = db.query(Games).filter(Games.game_id == "master-uno").one().pgn
    assert '[ChapterName "Uno"]' in pgn
    assert "1. e4 e5" in pgn


def test_reorder_rejects_a_partial_list():
    db = _session()
    _add_chapter(db, "uno", "Uno", "0000")
    _add_chapter(db, "dos", "Dos", "0001")
    db.commit()
    with pytest.raises(ValueError, match="cada capítulo"):
        reorder_coach_study_chapters(db, 1, "Grau", ["dos"])
