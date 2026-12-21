"""Análisis Stockfish posterior a la sesión de sparring (SPAR-09)."""

from __future__ import annotations

from datetime import datetime, timezone

import chess
import chess.pgn
from sqlalchemy.orm import Session
from sqlalchemy.orm.attributes import flag_modified

from models.module07_models import CoachGame, Module07AnalysisJob
from models.sparring_models import (
    SESSION_STATUS_CANCELLED,
    SESSION_STATUS_FINISHED,
    SparringSession,
)
from modules.module07.ingest import parse_games_from_pgn_text
from modules.module07.repository import create_analysis_job, create_games_from_ingest, get_job
from modules.sparring.moves import played_uci
from modules.sparring.sessions import (
    SparringSessionError,
    SparringSessionStateError,
    get_owned_session,
)

SPAR_SOURCE = "sparring"
SPAR_PLAYER = "Alumno"
SPAR_ANALYSIS_DEPTH = 8
SPAR_ANALYSIS_MULTIPV = 1
TERMINAL = frozenset({SESSION_STATUS_FINISHED, SESSION_STATUS_CANCELLED})


def _now_iso() -> str:
    return datetime.now(timezone.utc).replace(tzinfo=None).isoformat()


def _snapshot(row: SparringSession) -> dict:
    return dict(row.model_config_snapshot or {})


def rival_player_name(row: SparringSession) -> str:
    bot_elo = int(_snapshot(row).get("bot_elo") or 1600)
    return f"Maia {bot_elo}"


def session_pgn(row: SparringSession, *, review_side: str = "human") -> str:
    snapshot = _snapshot(row)
    bot_elo = int(snapshot.get("bot_elo") or 1600)
    human_white = row.human_color == "white"
    game = chess.pgn.Game()
    game.headers["Event"] = "Sparring"
    game.headers["Site"] = "ChessInsight"
    game.headers["White"] = SPAR_PLAYER if human_white else f"Maia {bot_elo}"
    game.headers["Black"] = f"Maia {bot_elo}" if human_white else SPAR_PLAYER
    game.headers["Result"] = row.result or "*"
    game.headers["SparringSession"] = row.id
    game.headers["SparringMode"] = row.mode or "normal"
    if review_side == "rival":
        game.headers["SparringReview"] = "rival"
    if row.initial_fen and row.initial_fen != chess.STARTING_FEN:
        game.headers["SetUp"] = "1"
        game.headers["FEN"] = row.initial_fen
        board = chess.Board(row.initial_fen)
    else:
        board = chess.Board()
    node = game
    for uci in list(row.prior_moves or []) + played_uci(row):
        move = chess.Move.from_uci(uci)
        if move not in board.legal_moves:
            raise SparringSessionError(f"Jugada inválida para el PGN: {uci}")
        node = node.add_variation(move)
        board.push(move)
    return str(game)


def _analysis_payload(row: SparringSession, job: Module07AnalysisJob | None, game: CoachGame | None) -> dict:
    stored = (_snapshot(row).get("analysis") or {}) if row.model_config_snapshot else {}
    return {
        "session_id": row.id,
        "source": SPAR_SOURCE,
        "coach_game_id": (game.id if game is not None else stored.get("coach_game_id")),
        "job_id": (job.id if job is not None else stored.get("job_id")),
        "status": (job.status if job is not None else stored.get("status")),
        "stockfish_depth": (
            job.stockfish_depth if job is not None else stored.get("stockfish_depth")
        ),
        "stockfish_multipv": (
            job.stockfish_multipv if job is not None else stored.get("stockfish_multipv")
        ),
        "error_message": job.error_message if job is not None else None,
        "requested_at": stored.get("requested_at"),
        "mode": row.mode,
        "plan_version_id": row.plan_version_id,
        "review": stored.get("review"),
        "rival_job_id": stored.get("rival_job_id"),
        "rival_coach_game_id": stored.get("rival_coach_game_id"),
        "rival_status": stored.get("rival_status"),
    }


def _mode_review(row: SparringSession) -> dict:
    moves = list(row.moves or [])
    human = [move.ply for move in moves if move.actor == "human"]
    rival = [move.ply for move in moves if move.actor == "bot"]
    separate = row.mode in {"conversion", "resistance"}
    return {
        "mode": row.mode,
        "plan_version_id": row.plan_version_id,
        "human_plies": human,
        "rival_plies": rival,
        "separate_sides": separate,
        "result_certifies_execution": False if separate else None,
        "note": (
            "El resultado no certifica la conversión ni invalida la mejor defensa."
            if separate
            else None
        ),
    }


def _load_game(db: Session, game_id: str | None, owner_user_id: int) -> CoachGame | None:
    if not game_id:
        return None
    return (
        db.query(CoachGame)
        .filter(CoachGame.id == game_id, CoachGame.owner_user_id == owner_user_id)
        .first()
    )


def _refresh_stored_status(db: Session, row: SparringSession, owner_user_id: int) -> dict:
    snapshot = _snapshot(row)
    stored = dict(snapshot.get("analysis") or {})
    job_id = stored.get("job_id")
    if job_id:
        job = get_job(db, job_id, owner_user_id)
        if job is not None:
            stored["status"] = job.status
    rival_job_id = stored.get("rival_job_id")
    if rival_job_id:
        rival_job = get_job(db, rival_job_id, owner_user_id)
        if rival_job is not None:
            stored["rival_status"] = rival_job.status
    snapshot["analysis"] = stored
    row.model_config_snapshot = snapshot
    flag_modified(row, "model_config_snapshot")
    db.commit()
    db.refresh(row)
    return stored


def _ingest_side(
    db: Session,
    row: SparringSession,
    owner_user_id: int,
    *,
    review_side: str,
    player_username: str,
) -> CoachGame:
    pgn = session_pgn(row, review_side=review_side)
    parsed = parse_games_from_pgn_text(pgn, player_username=player_username, max_games=1)
    games, _flags = create_games_from_ingest(
        db,
        owner_user_id=owner_user_id,
        parsed_games=list(parsed.games),
        source=SPAR_SOURCE,
        import_provenance=[
            {
                "source": SPAR_SOURCE,
                "sparring_session_id": row.id,
                "human_color": row.human_color,
                "review_side": review_side,
                "mode": row.mode,
            }
        ],
    )
    if not games:
        raise SparringSessionError("No se pudo guardar la partida de sparring")
    game = games[0]
    game.source = SPAR_SOURCE
    provenance = dict(game.import_provenance or {})
    provenance["source"] = SPAR_SOURCE
    provenance["sparring_session_id"] = row.id
    provenance["review_side"] = review_side
    provenance["mode"] = row.mode
    game.import_provenance = provenance
    flag_modified(game, "import_provenance")
    db.commit()
    db.refresh(game)
    return game


def get_session_analysis(db: Session, session_id: str, owner_user_id: int) -> dict:
    row = get_owned_session(db, session_id, owner_user_id)
    stored = _snapshot(row).get("analysis") or {}
    job_id = stored.get("job_id")
    if not job_id:
        raise SparringSessionStateError("La sesión todavía no tiene análisis")
    stored = _refresh_stored_status(db, row, owner_user_id)
    job = get_job(db, job_id, owner_user_id)
    game = _load_game(db, stored.get("coach_game_id"), owner_user_id)
    return _analysis_payload(row, job, game)


def request_session_analysis(db: Session, session_id: str, owner_user_id: int) -> tuple[dict, bool]:
    """Devuelve (payload, created). Un segundo POST reusa el mismo job."""
    row = get_owned_session(db, session_id, owner_user_id)
    if row.status not in TERMINAL:
        raise SparringSessionStateError("El análisis empieza cuando la sesión terminó")
    if not played_uci(row) and not list(row.prior_moves or []):
        raise SparringSessionError("La sesión no tiene jugadas para analizar")

    stored = _snapshot(row).get("analysis") or {}
    existing_job_id = stored.get("job_id")
    if existing_job_id:
        job = get_job(db, existing_job_id, owner_user_id)
        game = _load_game(db, stored.get("coach_game_id"), owner_user_id)
        if job is not None:
            stored = _refresh_stored_status(db, row, owner_user_id)
            return _analysis_payload(row, job, game), False

    game = _ingest_side(
        db, row, owner_user_id, review_side="human", player_username=SPAR_PLAYER
    )
    job = create_analysis_job(
        db,
        owner_user_id=owner_user_id,
        game_ids=[game.id],
        player_username=SPAR_PLAYER,
        depth=SPAR_ANALYSIS_DEPTH,
        multipv=SPAR_ANALYSIS_MULTIPV,
    )
    rival_game = None
    rival_job = None
    if row.mode in {"conversion", "resistance"}:
        rival_name = rival_player_name(row)
        rival_game = _ingest_side(
            db, row, owner_user_id, review_side="rival", player_username=rival_name
        )
        rival_job = create_analysis_job(
            db,
            owner_user_id=owner_user_id,
            game_ids=[rival_game.id],
            player_username=rival_name,
            depth=SPAR_ANALYSIS_DEPTH,
            multipv=SPAR_ANALYSIS_MULTIPV,
        )
    snapshot = _snapshot(row)
    snapshot["analysis"] = {
        "source": SPAR_SOURCE,
        "coach_game_id": game.id,
        "job_id": job.id,
        "status": job.status,
        "stockfish_depth": job.stockfish_depth,
        "stockfish_multipv": job.stockfish_multipv,
        "requested_at": _now_iso(),
        "review": _mode_review(row),
        "rival_coach_game_id": rival_game.id if rival_game is not None else None,
        "rival_job_id": rival_job.id if rival_job is not None else None,
        "rival_status": rival_job.status if rival_job is not None else None,
    }
    row.model_config_snapshot = snapshot
    flag_modified(row, "model_config_snapshot")
    db.commit()
    db.refresh(row)
    db.refresh(job)
    return _analysis_payload(row, job, game), True
