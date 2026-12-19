"""BUG-136: saving one study chapter must not rewrite a sibling."""

from __future__ import annotations

import sys
from pathlib import Path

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
from modules.game_import.master_games import master_game_id_from_pgn  # noqa: E402
from modules.module07.repository import update_coach_game_study_pgn  # noqa: E402

CHAPTER_A = """[Event "Estudio"]
[White "A"]
[Black "B"]
[Result "*"]
[StudyName "Grau"]
[ChapterName "Uno"]

{Nota A} 1. e4 e5 *
"""

CHAPTER_B = """[Event "Estudio"]
[White "A"]
[Black "B"]
[Result "*"]
[StudyName "Grau"]
[ChapterName "Dos"]

{Nota B} 1. d4 d5 *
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


def test_saving_one_shared_chapter_leaves_the_sibling_pgn():
    db = _session()
    shared_id = "shared-master"
    db.add(
        Games(
            game_id=shared_id,
            pgn=CHAPTER_A,
            white_player="A",
            black_player="B",
            result="*",
            corpus_type="personal",
            speed_class="unknown",
        )
    )
    db.add(
        CoachGame(
            id="chapter-a",
            master_game_id=shared_id,
            owner_user_id=1,
            content_game_id=shared_id,
            player_username="a",
            player_color="white",
            speed_class="unknown",
            corpus_type="personal",
        )
    )
    db.add(
        CoachGame(
            id="chapter-b",
            master_game_id=shared_id,
            owner_user_id=1,
            content_game_id="legacy-b",
            player_username="a",
            player_color="white",
            speed_class="unknown",
            corpus_type="personal",
        )
    )
    db.commit()

    saved = update_coach_game_study_pgn(db, "chapter-a", 1, CHAPTER_B.replace("Dos", "Uno"))
    assert saved is not None
    db.refresh(saved)
    sibling = db.query(CoachGame).filter(CoachGame.id == "chapter-b").one()
    sibling_master = db.query(Games).filter(Games.game_id == sibling.master_game_id).one()
    assert sibling.master_game_id == shared_id
    assert "Nota A" in (sibling_master.pgn or "")
    assert "1. d4" not in (sibling_master.pgn or "")
    assert saved.master_game_id != shared_id
    assert saved.master_game_id == master_game_id_from_pgn(saved.master_game.pgn)
    assert "1. d4" in (saved.master_game.pgn or "")
