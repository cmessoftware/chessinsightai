"""PGM-FEAT-01: shared PGN Mentor library catalog (any authenticated user)."""

from __future__ import annotations

import os
from typing import Any

from sqlalchemy.orm import Session, joinedload

from models.database_models import Games
from models.module07_models import CoachGame
from modules.module07.repository import get_game
from modules.pgm.mentor_roster import roster_players

PGM_MENTOR_PROVIDER = "pgn_mentor"
PGM_MENTOR_GAMES_PAGE_SIZE = 25


def library_owner_user_id() -> int:
    return int(os.environ.get("PGM_LIBRARY_OWNER_USER_ID", "0") or 0)


def is_mentor_coach_game(row: CoachGame) -> bool:
    prov = row.import_provenance if isinstance(row.import_provenance, dict) else {}
    return prov.get("provider") == PGM_MENTOR_PROVIDER


def mentor_slug(row: CoachGame) -> str | None:
    if not is_mentor_coach_game(row):
        return None
    prov = row.import_provenance or {}
    slug = (prov.get("player_slug") or "").strip()
    return slug or None


def infer_gm_color(
    white_player: str | None,
    black_player: str | None,
    *,
    slug: str,
    display_name: str | None = None,
) -> str | None:
    """Which side the curated GM plays in this game (white or black)."""
    w = (white_player or "").lower()
    b = (black_player or "").lower()
    needles: set[str] = {slug.lower()}
    label = (display_name or slug).lower()
    for part in label.replace(",", " ").replace(".", " ").split():
        if len(part) > 2:
            needles.add(part)
    in_w = any(n in w for n in needles)
    in_b = any(n in b for n in needles)
    if in_w and not in_b:
        return "white"
    if in_b and not in_w:
        return "black"
    if in_w and in_b:
        return "white" if slug.lower() in w else "black"
    return None


def _roster_display_map() -> dict[str, str]:
    return {
        str(item.get("slug") or ""): str(item.get("display") or item.get("slug") or "")
        for item in roster_players()
        if item.get("slug")
    }


def list_mentors(db: Session) -> list[dict[str, Any]]:
    """GM slugs with game counts in the shared library."""
    owner = library_owner_user_id()
    if owner < 1:
        return []
    rows = db.query(CoachGame).filter(CoachGame.owner_user_id == owner).all()
    counts: dict[str, int] = {}
    for row in rows:
        slug = mentor_slug(row)
        if slug:
            counts[slug] = counts.get(slug, 0) + 1
    displays = _roster_display_map()
    out = [
        {
            "slug": slug,
            "display_name": displays.get(slug) or slug,
            "game_count": count,
        }
        for slug, count in sorted(counts.items(), key=lambda item: item[0].lower())
    ]
    return out


def _mentor_rows_for_slug(db: Session, slug: str) -> list[CoachGame]:
    owner = library_owner_user_id()
    if owner < 1:
        return []
    slug_key = slug.strip()
    if not slug_key:
        return []
    rows = (
        db.query(CoachGame)
        .options(joinedload(CoachGame.master_game))
        .filter(CoachGame.owner_user_id == owner)
        .order_by(CoachGame.last_imported_at.desc())
        .all()
    )
    return [row for row in rows if mentor_slug(row) == slug_key]


def list_mentor_games(
    db: Session,
    slug: str,
    *,
    gm_color: str | None = None,
    eco: str | None = None,
    result: str | None = None,
    has_comments: bool | None = None,
    limit: int = PGM_MENTOR_GAMES_PAGE_SIZE,
    offset: int = 0,
) -> tuple[list[dict[str, Any]], int]:
    displays = _roster_display_map()
    display = displays.get(slug) or slug
    rows = _mentor_rows_for_slug(db, slug)
    items: list[dict[str, Any]] = []
    for row in rows:
        master: Games | None = row.master_game
        if master is None:
            continue
        side = infer_gm_color(
            master.white_player,
            master.black_player,
            slug=slug,
            display_name=display,
        )
        prov = row.import_provenance if isinstance(row.import_provenance, dict) else {}
        if gm_color and side != gm_color:
            continue
        if eco and (master.eco or "").strip().upper() != eco.strip().upper():
            continue
        if result and (master.result or "").strip() != result.strip():
            continue
        if has_comments is True and not prov.get("has_comments"):
            continue
        if has_comments is False and prov.get("has_comments"):
            continue
        items.append(
            {
                "id": row.id,
                "slug": slug,
                "display_name": display,
                "gm_color": side,
                "white_player": master.white_player,
                "black_player": master.black_player,
                "result": master.result,
                "eco": master.eco,
                "opening": master.opening,
                "date_played": master.date_played,
                "has_comments": bool(prov.get("has_comments")),
                "speed_class": row.speed_class,
            }
        )
    total = len(items)
    page = items[offset : offset + max(1, min(limit, 500))]
    return page, total


def get_shared_mentor_game(db: Session, game_id: str, viewer_user_id: int) -> CoachGame | None:
    """Own library first; else read-only PGM mentor row on the library owner account."""
    own = get_game(db, game_id, viewer_user_id)
    if own is not None:
        return own
    owner = library_owner_user_id()
    if owner < 1:
        return None
    row = (
        db.query(CoachGame)
        .options(joinedload(CoachGame.master_game))
        .filter(CoachGame.id == game_id, CoachGame.owner_user_id == owner)
        .first()
    )
    if row is None or not is_mentor_coach_game(row):
        return None
    return row