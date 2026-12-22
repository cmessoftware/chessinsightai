"""SPAR-04…14 y SPAR-27 — sesiones, jugadas, modos, suspensión y análisis."""

from __future__ import annotations

from typing import Any, Literal, Optional

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from database import get_db
from modules.module07.worker import run_analysis_job
from modules.sparring.analysis import get_session_analysis, request_session_analysis
from modules.sparring.bot_turn import maybe_play_bot_turn
from modules.sparring.outbox import list_session_events
from modules.sparring.finish import adjourn_session, finish_session, settle_if_over, settle_timeout
from modules.sparring.moves import (
    SparringMoveConflict,
    commit_human_move,
    move_to_dict,
)
from modules.sparring.sessions import (
    SparringSessionError,
    SparringSessionNotFound,
    SparringSessionStateError,
    create_session,
    get_owned_session,
    list_adjourned_sessions,
    session_to_dict,
    start_session,
)

router = APIRouter(prefix="/api/v1/sparring", tags=["sparring"])


class SparringSessionCreate(BaseModel):
    human_color: Literal["white", "black"]
    initial_fen: Optional[str] = None
    prior_moves: list[str] = Field(default_factory=list)
    history_complete: bool = True
    mode: str = "normal"
    time_control: Optional[dict[str, Any]] = None
    bot_elo: int = Field(default=1600, ge=1100, le=1900)
    human_elo: int = Field(default=1500, ge=1100, le=1900)
    plan_version_id: Optional[str] = None
    exercise_version_id: Optional[str] = None
    pgn: Optional[str] = None
    pgn_ply: Optional[int] = Field(default=None, ge=0)
    think_time: Optional[str | dict[str, Any]] = None


class SparringMoveCreate(BaseModel):
    uci: str
    expected_ply: int = Field(ge=1)
    request_id: str = Field(min_length=1, max_length=64)
    elapsed_ms: Optional[int] = Field(default=None, ge=0)
    clock_state: Optional[dict[str, Any]] = None


class SparringFinishCreate(BaseModel):
    reason: Literal["resign", "abandon"] = "resign"


def _require_user_id(request: Request) -> int:
    user = getattr(request.state, "user", None) or {}
    uid = user.get("user_id")
    if uid is None:
        raise HTTPException(status_code=401, detail="Authentication required")
    return int(uid)


def _http_error(exc: Exception) -> HTTPException:
    if isinstance(exc, SparringSessionNotFound):
        return HTTPException(status_code=404, detail="Sesión no encontrada")
    if isinstance(exc, (SparringSessionStateError, SparringMoveConflict)):
        return HTTPException(status_code=409, detail=str(exc))
    if isinstance(exc, SparringSessionError):
        return HTTPException(status_code=422, detail=str(exc))
    raise exc


@router.post("/sessions")
def post_sparring_session(
    body: SparringSessionCreate,
    request: Request,
    db: Session = Depends(get_db),
):
    owner_id = _require_user_id(request)
    try:
        row = create_session(
            db,
            owner_user_id=owner_id,
            human_color=body.human_color,
            initial_fen=body.initial_fen,
            prior_moves=body.prior_moves,
            history_complete=body.history_complete,
            mode=body.mode,
            time_control=body.time_control,
            bot_elo=body.bot_elo,
            human_elo=body.human_elo,
            plan_version_id=body.plan_version_id,
            exercise_version_id=body.exercise_version_id,
            pgn=body.pgn,
            pgn_ply=body.pgn_ply,
            think_time=body.think_time,
        )
    except (SparringSessionError, SparringSessionNotFound, SparringSessionStateError) as exc:
        raise _http_error(exc) from exc
    return session_to_dict(row)


@router.get("/sessions")
def get_sparring_sessions(
    request: Request,
    db: Session = Depends(get_db),
):
    owner_id = _require_user_id(request)
    return {"items": list_adjourned_sessions(db, owner_id)}


@router.post("/sessions/{session_id}/adjourn")
def post_sparring_session_adjourn(
    session_id: str,
    request: Request,
    db: Session = Depends(get_db),
):
    owner_id = _require_user_id(request)
    try:
        row = adjourn_session(db, session_id, owner_id)
    except (SparringSessionError, SparringSessionNotFound, SparringSessionStateError) as exc:
        raise _http_error(exc) from exc
    return session_to_dict(row)


@router.get("/sessions/{session_id}")
def get_sparring_session(
    session_id: str,
    request: Request,
    db: Session = Depends(get_db),
):
    owner_id = _require_user_id(request)
    try:
        row = get_owned_session(db, session_id, owner_id)
        row = settle_timeout(db, row)
        row = settle_if_over(db, row)
    except SparringSessionNotFound as exc:
        raise _http_error(exc) from exc
    return session_to_dict(row)


@router.post("/sessions/{session_id}/start")
def post_sparring_session_start(
    session_id: str,
    request: Request,
    db: Session = Depends(get_db),
):
    owner_id = _require_user_id(request)
    try:
        row = start_session(db, session_id, owner_id)
        row = maybe_play_bot_turn(db, row.id, owner_id)
        row = settle_if_over(db, row)
    except (SparringSessionError, SparringSessionNotFound, SparringSessionStateError) as exc:
        raise _http_error(exc) from exc
    return _with_display(row)


def _with_display(row):
    payload = session_to_dict(row)
    meta = getattr(row, "display_meta", None) or {}
    if meta:
        payload["model_latency_ms"] = meta.get("model_latency_ms")
        payload["display_delay_ms"] = meta.get("display_delay_ms")
    return payload


@router.post("/sessions/{session_id}/moves")
def post_sparring_session_move(
    session_id: str,
    body: SparringMoveCreate,
    request: Request,
    db: Session = Depends(get_db),
):
    owner_id = _require_user_id(request)
    try:
        row, move = commit_human_move(
            db,
            session_id,
            owner_id,
            uci=body.uci,
            expected_ply=body.expected_ply,
            request_id=body.request_id,
            elapsed_ms=body.elapsed_ms,
            clock_state=body.clock_state,
        )
        row = maybe_play_bot_turn(db, row.id, owner_id)
    except (
        SparringSessionError,
        SparringSessionNotFound,
        SparringSessionStateError,
        SparringMoveConflict,
    ) as exc:
        raise _http_error(exc) from exc
    payload = _with_display(row)
    payload["last_move"] = move_to_dict(row.moves[-1] if row.moves else move)
    return payload


@router.post("/sessions/{session_id}/finish")
def post_sparring_session_finish(
    session_id: str,
    request: Request,
    db: Session = Depends(get_db),
    body: SparringFinishCreate | None = None,
):
    owner_id = _require_user_id(request)
    reason = body.reason if body is not None else "resign"
    try:
        row = finish_session(db, session_id, owner_id, reason=reason)
    except (SparringSessionError, SparringSessionNotFound, SparringSessionStateError) as exc:
        raise _http_error(exc) from exc
    return session_to_dict(row)


@router.post("/sessions/{session_id}/analysis")
def post_sparring_session_analysis(
    session_id: str,
    request: Request,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    owner_id = _require_user_id(request)
    try:
        payload, created = request_session_analysis(db, session_id, owner_id)
    except (SparringSessionError, SparringSessionNotFound, SparringSessionStateError) as exc:
        raise _http_error(exc) from exc
    if created and payload.get("job_id"):
        background_tasks.add_task(run_analysis_job, payload["job_id"], owner_id)
        if payload.get("rival_job_id"):
            background_tasks.add_task(run_analysis_job, payload["rival_job_id"], owner_id)
    return payload


@router.get("/sessions/{session_id}/analysis")
def get_sparring_session_analysis(
    session_id: str,
    request: Request,
    db: Session = Depends(get_db),
):
    owner_id = _require_user_id(request)
    try:
        return get_session_analysis(db, session_id, owner_id)
    except (SparringSessionError, SparringSessionNotFound, SparringSessionStateError) as exc:
        raise _http_error(exc) from exc


@router.get("/sessions/{session_id}/events")
def get_sparring_session_events(
    session_id: str,
    request: Request,
    db: Session = Depends(get_db),
):
    owner_id = _require_user_id(request)
    try:
        get_owned_session(db, session_id, owner_id)
    except (SparringSessionError, SparringSessionNotFound, SparringSessionStateError) as exc:
        raise _http_error(exc) from exc
    return {"events": list_session_events(db, session_id)}
