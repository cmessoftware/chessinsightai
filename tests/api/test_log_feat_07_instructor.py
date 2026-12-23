"""LOG-FEAT-07 — instructor role owns student groups without global user access."""

from __future__ import annotations

import sys
from pathlib import Path

import pytest
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

ROOT = Path(__file__).resolve().parents[2]
SRC_API = ROOT / "src" / "api"
if str(SRC_API) not in sys.path:
    sys.path.insert(0, str(SRC_API))

from models.database_models import UserGroup, UserGroupMember, UserGroupRole  # noqa: E402
from services.group_service import (  # noqa: E402
    GroupError,
    GroupNotFound,
    clear_instructor_assignments,
    create_group,
    list_groups,
    list_instructor_students,
    require_instructor_group,
    set_group_members,
    set_instructor_group_members,
    update_group,
)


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
                "(4, 'luis', 'luis@x.com', '[\"user\"]'), "
                "(5, 'admin', 'admin@x.com', '[\"admin\"]')"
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


def test_instructor_creates_and_lists_only_own_groups(db):
    own = create_group(db, "Inicial", instructor_id=1)
    create_group(db, "Avanzado", instructor_id=2)
    create_group(db, "Club")

    assert own["instructor_id"] == 1
    assert own["instructor_username"] == "profe"
    listed = list_groups(db, instructor_id=1)
    assert [group["name"] for group in listed] == ["Inicial"]

    with pytest.raises(GroupError):
        create_group(db, "No instructor", instructor_id=3)


def test_instructor_adds_only_user_students_and_cannot_steal(db):
    own = create_group(db, "Inicial", instructor_id=1)
    other = create_group(db, "Avanzado", instructor_id=2)
    club = create_group(db, "Club")
    set_group_members(db, other["id"], [4])
    set_group_members(db, club["id"], [3])

    with pytest.raises(GroupError):
        set_instructor_group_members(db, own["id"], [5], instructor_id=1)
    with pytest.raises(GroupError):
        set_instructor_group_members(db, own["id"], [4], instructor_id=1)
    with pytest.raises(GroupError):
        set_instructor_group_members(db, own["id"], [3], instructor_id=1)

    set_group_members(db, club["id"], [])
    stored = set_instructor_group_members(db, own["id"], [3], instructor_id=1)
    assert [member["username"] for member in stored["members"]] == ["ana"]

    names = [student["username"] for student in list_instructor_students(db, 1)]
    assert names == ["ana"]
    assert "luis" not in names
    assert "admin" not in names


def test_instructor_cannot_touch_another_group_and_losing_role_clears_owner(db):
    own = create_group(db, "Inicial", instructor_id=1)
    other = create_group(db, "Avanzado", instructor_id=2)

    with pytest.raises(GroupNotFound):
        require_instructor_group(db, other["id"], 1)

    update_group(db, own["id"], instructor_id=2, set_instructor=True)
    assert list_groups(db, instructor_id=1) == []

    update_group(db, other["id"], instructor_id=1, set_instructor=True)
    clear_instructor_assignments(db, 1)
    cleared = [group for group in list_groups(db) if group["id"] == other["id"]][0]
    assert cleared["instructor_id"] is None
