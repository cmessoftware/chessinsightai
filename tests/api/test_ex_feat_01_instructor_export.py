"""EX-FEAT-01 — instructor clones owned games or a study into assigned students."""

from __future__ import annotations

import sys
from pathlib import Path
from types import SimpleNamespace

import pytest
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "src"
SRC_API = SRC / "api"
for path in (str(SRC), str(SRC_API)):
    if path not in sys.path:
        sys.path.insert(0, path)

from models.database_models import UserGroup, UserGroupMember, UserGroupRole  # noqa: E402
from modules.module07.instructor_export import (  # noqa: E402
    ExportError,
    collect_export_games,
    export_material_to_students,
    list_export_targets,
    require_instructor_roles,
    resolve_recipient_ids,
)
from services.group_service import create_group, set_group_members  # noqa: E402


PGN = """
[Event "Test"]
[White "Alice"]
[Black "Bob"]
[Result "1-0"]

1. e4 e5 1-0
"""


@pytest.fixture
def db():
    engine = create_engine("sqlite://")
    with engine.begin() as conn:
        conn.execute(
            text(
                "CREATE TABLE users ("
                "id INTEGER PRIMARY KEY, username VARCHAR(50), email VARCHAR(100), roles TEXT)"
            )
        )
        conn.execute(
            text(
                "INSERT INTO users (id, username, email, roles) VALUES "
                "(1, 'profe', 'profe@x.com', '[\"instructor\"]'), "
                "(2, 'otra', 'otra@x.com', '[\"instructor\"]'), "
                "(3, 'ana', 'ana@x.com', '[\"user\"]'), "
                "(4, 'luis', 'luis@x.com', '[\"user\"]')"
            )
        )
    UserGroup.__table__.create(engine)
    UserGroupMember.__table__.create(engine)
    UserGroupRole.__table__.create(engine)
    session = sessionmaker(bind=engine)()
    try:
        yield session
    finally:
        session.close()


def _assign_students(db):
    own = create_group(db, "Inicial", instructor_id=1)
    other = create_group(db, "Avanzado", instructor_id=2)
    set_group_members(db, own["id"], [3])
    set_group_members(db, other["id"], [4])
    return own, other


def test_only_instructor_role_can_export():
    require_instructor_roles(["instructor"])
    with pytest.raises(ExportError):
        require_instructor_roles(["user"])
    with pytest.raises(ExportError):
        require_instructor_roles(["admin"])


def test_export_targets_and_recipients_stay_inside_assigned_groups(db):
    own, other = _assign_students(db)
    targets = list_export_targets(db, 1)
    assert [group["name"] for group in targets["groups"]] == ["Inicial"]
    assert [student["username"] for student in targets["students"]] == ["ana"]

    assert resolve_recipient_ids(db, 1, student_ids=[3], group_ids=None) == [3]
    assert resolve_recipient_ids(db, 1, student_ids=None, group_ids=[own["id"]]) == [3]

    with pytest.raises(ExportError):
        resolve_recipient_ids(db, 1, student_ids=[4], group_ids=None)
    with pytest.raises(ExportError):
        resolve_recipient_ids(db, 1, student_ids=None, group_ids=[other["id"]])
    with pytest.raises(ExportError):
        resolve_recipient_ids(db, 1, student_ids=None, group_ids=None)


def test_collect_export_games_requires_owned_library(monkeypatch):
    owned = SimpleNamespace(
        id="g1",
        pgn=PGN,
        corpus_type="personal",
        import_provenance={"study_order": "0001"},
    )

    def fake_get_game(_db, game_id, owner):
        if game_id == "g1" and owner == 1:
            return owned
        return None

    monkeypatch.setattr(
        "modules.module07.instructor_export.get_game", fake_get_game
    )
    games = collect_export_games(None, 1, game_ids=["g1"], study_name=None)
    assert games[0]["game_id"] == "g1"
    with pytest.raises(ExportError):
        collect_export_games(None, 1, game_ids=["missing"], study_name=None)


def test_export_clones_each_game_into_each_student(db, monkeypatch):
    _assign_students(db)
    owned = SimpleNamespace(
        id="g1",
        pgn=PGN,
        corpus_type="personal",
        import_provenance={},
    )
    calls = []

    monkeypatch.setattr(
        "modules.module07.instructor_export.get_game",
        lambda _db, game_id, owner: owned if game_id == "g1" and owner == 1 else None,
    )

    def fake_ingest(db, **kwargs):
        calls.append(kwargs)
        return [SimpleNamespace(id="copy")], [True]

    monkeypatch.setattr(
        "modules.module07.instructor_export.create_games_from_ingest", fake_ingest
    )
    result = export_material_to_students(
        db, 1, game_ids=["g1"], student_ids=[3]
    )
    assert result["games"] == 1
    assert result["students"] == 1
    assert result["deliveries"][0]["created"] == 1
    assert calls[0]["owner_user_id"] == 3
    assert calls[0]["source"] == "instructor_export"
    assert calls[0]["parsed_games"][0].pgn
