"""PGM-FEAT-09: module shell — API routes and attempts schema."""

from __future__ import annotations

from api.routers.pgm import router
from models.module07_models import PgmAttempt


def test_pgm_routes_stay_under_the_pgm_prefix():
    paths = {route.path for route in router.routes}
    assert paths == {
        "/api/v1/pgm/mentors",
        "/api/v1/pgm/mentors/{slug}/games",
        "/api/v1/pgm/games/{game_id}",
        "/api/v1/pgm/games/{game_id}/attempts",
    }
    attempts = [route for route in router.routes if route.path.endswith("/attempts")]
    methods = set().union(*(route.methods for route in attempts))
    assert methods == {"GET", "POST"}
    assert all(not path.startswith("/api/v1/sparring") for path in paths)


def test_pgm_attempts_schema():
    columns = {column.name for column in PgmAttempt.__table__.columns}
    assert columns == {
        "id",
        "user_id",
        "game_id",
        "gm_color",
        "score",
        "average_cp_loss",
        "plies",
        "ply_scores",
        "created_at",
    }
    assert PgmAttempt.__tablename__ == "pgm_attempts"
