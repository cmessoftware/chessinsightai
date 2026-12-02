"""PGM — play as grandmaster (catalog FEAT-01)."""

from __future__ import annotations

from typing import Any, Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from database import get_db
from modules.module07.repository import display_title_from_game
from modules.pgm.attempts import attempt_history, record_attempt
from modules.pgm.catalog import (
    PGM_MENTOR_GAMES_PAGE_SIZE,
    get_shared_mentor_game,
    infer_gm_color,
    library_owner_user_id,
    list_mentor_games,
    list_mentors,
    mentor_slug,
)
from modules.pgm.mentor_roster import roster_players

router = APIRouter(prefix="/api/v1/pgm", tags=["pgm"])


class PgmAttemptIn(BaseModel):
    gm_color: Literal["white", "black"]
    score: int = Field(ge=0, le=100)
    average_cp_loss: float | None = None
    plies: int = Field(ge=1, le=400)
    ply_scores: list[dict[str, Any]] = Field(default_factory=list)


def _require_user_id(request: Request) -> int:
    user = getattr(request.state, "user", None) or {}
    uid = user.get("user_id")
    if uid is None:
        raise HTTPException(status_code=401, detail="Authentication required")
    return int(uid)


@router.get("/mentors")
def get_pgm_mentors(request: Request, db: Session = Depends(get_db)):
    """List GMs in the shared PGN Mentor library (PGM-FEAT-01)."""
    _require_user_id(request)
    if library_owner_user_id() < 1:
        raise HTTPException(
            status_code=503,
            detail="Biblioteca PGM no configurada (PGM_LIBRARY_OWNER_USER_ID).",
        )
    return {"items": list_mentors(db)}


@router.get("/mentors/{slug}/games")
def get_pgm_mentor_games(
    slug: str,
    request: Request,
    db: Session = Depends(get_db),
    gm_color: Optional[str] = Query(None, pattern="^(white|black)$"),
    eco: Optional[str] = None,
    result: Optional[str] = None,
    has_comments: Optional[bool] = None,
    limit: int = Query(PGM_MENTOR_GAMES_PAGE_SIZE, ge=1, le=200),
    offset: int = Query(0, ge=0),
):
    _require_user_id(request)
    if library_owner_user_id() < 1:
        raise HTTPException(status_code=503, detail="Biblioteca PGM no configurada.")
    items, total = list_mentor_games(
        db,
        slug,
        gm_color=gm_color,
        eco=eco,
        result=result,
        has_comments=has_comments,
        limit=limit,
        offset=offset,
    )
    return {"slug": slug, "items": items, "total": total, "limit": limit, "offset": offset}


@router.get("/games/{game_id}")
def get_pgm_game(game_id: str, request: Request, db: Session = Depends(get_db)):
    """Read-only access to a shared mentor game (for analysis shell)."""
    viewer = _require_user_id(request)
    row = get_shared_mentor_game(db, game_id, viewer)
    if row is None:
        raise HTTPException(status_code=404, detail="Partida no encontrada.")
    master = row.master_game
    slug = mentor_slug(row) or (row.import_provenance or {}).get("player_slug")
    displays = {p["slug"]: p.get("display") or p["slug"] for p in roster_players()}
    display_name = displays.get(slug) if slug else None
    gm_color = None
    if slug and master:
        gm_color = infer_gm_color(
            master.white_player,
            master.black_player,
            slug=slug,
            display_name=display_name,
        )
    return {
        "id": row.id,
        "slug": slug,
        "display_name": display_name,
        "gm_color": gm_color,
        "display_title": display_title_from_game(row),
        "white_player": master.white_player if master else None,
        "black_player": master.black_player if master else None,
        "result": master.result if master else None,
        "eco": master.eco if master else None,
        "corpus_type": row.corpus_type,
        "shared_library": row.owner_user_id != viewer,
    }


@router.get("/games/{game_id}/attempts")
def get_pgm_attempts(
    game_id: str,
    request: Request,
    db: Session = Depends(get_db),
    gm_color: str = Query(..., pattern="^(white|black)$"),
):
    """PGM-FEAT-07: previous attempts for this user, game and color."""
    viewer = _require_user_id(request)
    if get_shared_mentor_game(db, game_id, viewer) is None:
        raise HTTPException(status_code=404, detail="Partida no encontrada.")
    return attempt_history(db, user_id=viewer, game_id=game_id, gm_color=gm_color)


@router.post("/games/{game_id}/attempts")
def post_pgm_attempt(
    game_id: str,
    body: PgmAttemptIn,
    request: Request,
    db: Session = Depends(get_db),
):
    """PGM-FEAT-07: append one finished attempt. Does not delete earlier ones."""
    viewer = _require_user_id(request)
    if get_shared_mentor_game(db, game_id, viewer) is None:
        raise HTTPException(status_code=404, detail="Partida no encontrada.")
    return record_attempt(
        db,
        user_id=viewer,
        game_id=game_id,
        gm_color=body.gm_color,
        score=body.score,
        average_cp_loss=body.average_cp_loss,
        plies=body.plies,
        ply_scores=body.ply_scores,
    )
