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


def session_pgn(row: SparringSession) -> str:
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
    }


def get_session_analysis(db: Session, session_id: str, owner_user_id: int) -> dict:
    row = get_owned_session(db, session_id, owner_user_id)
    stored = _snapshot(row).get("analysis") or {}
    job_id = stored.get("job_id")
    game_id = stored.get("coach_game_id")
    if not job_id:
        raise SparringSessionStateError("La sesión todavía no tiene análisis")
    job = get_job(db, job_id, owner_user_id)
    game = None
    if game_id:
        game = (
            db.query(CoachGame)
            .filter(CoachGame.id == game_id, CoachGame.owner_user_id == owner_user_id)
            .first()
        )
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
        game = None
        game_id = stored.get("coach_game_id")
        if game_id:
            game = (
                db.query(CoachGame)
                .filter(CoachGame.id == game_id, CoachGame.owner_user_id == owner_user_id)
                .first()
            )
        if job is not None:
            return _analysis_payload(row, job, game), False

    pgn = session_pgn(row)
    parsed = parse_games_from_pgn_text(pgn, player_username=SPAR_PLAYER, max_games=1)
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
    game.import_provenance = provenance
    flag_modified(game, "import_provenance")
    db.commit()
    db.refresh(game)

    job = create_analysis_job(
        db,
        owner_user_id=owner_user_id,
        game_ids=[game.id],
        player_username=SPAR_PLAYER,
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
    }
    row.model_config_snapshot = snapshot
    flag_modified(row, "model_config_snapshot")
    db.commit()
    db.refresh(row)
    db.refresh(job)
    return _analysis_payload(row, job, game), True
