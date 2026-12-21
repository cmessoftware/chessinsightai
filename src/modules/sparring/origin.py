"""Origen de una sesión de sparring: inicio, FEN, PGN o ejercicio (SPAR-13)."""

from __future__ import annotations

import io

import chess
import chess.pgn

from modules.sparring.sessions import START_FEN, SparringSessionError

ORIGIN_START = "start"
ORIGIN_FEN = "fen"
ORIGIN_PGN = "pgn"
ORIGIN_EXERCISE = "exercise"


def position_from_pgn(pgn_text: str, ply: int | None = None) -> tuple[str, list[str]]:
    text = (pgn_text or "").strip()
    if not text:
        raise SparringSessionError("PGN vacío")
    game = chess.pgn.read_game(io.StringIO(text))
    if game is None:
        raise SparringSessionError("PGN inválido")
    board = game.board()
    try:
        initial_fen = board.fen()
    except ValueError as exc:
        raise SparringSessionError("PGN inválido") from exc
    moves: list[str] = []
    for move in game.mainline_moves():
        if move not in board.legal_moves:
            raise SparringSessionError(f"Jugada ilegal en el PGN: {move.uci()}")
        moves.append(move.uci())
        board.push(move)
    if not moves and not game.headers.get("FEN"):
        raise SparringSessionError("PGN inválido")
    if ply is None:
        return initial_fen, moves
    if ply < 0 or ply > len(moves):
        raise SparringSessionError("El ply queda fuera del PGN")
    return initial_fen, moves[:ply]


def resolve_session_origin(
    *,
    initial_fen: str | None,
    prior_moves: list[str] | None,
    history_complete: bool,
    pgn: str | None,
    pgn_ply: int | None,
    exercise_version_id: str | None,
) -> dict:
    """Devuelve FEN, jugadas previas, historia y metadata de origen."""
    exercise_id = (exercise_version_id or "").strip() or None
    pgn_text = (pgn or "").strip() or None
    fen_in = (initial_fen or "").strip() or None
    moves_in = [str(item).strip() for item in (prior_moves or []) if str(item).strip()]

    if pgn_text:
        fen, moves = position_from_pgn(pgn_text, pgn_ply)
        kind = ORIGIN_EXERCISE if exercise_id else ORIGIN_PGN
        complete = True
    elif fen_in:
        fen = fen_in
        moves = moves_in
        kind = ORIGIN_EXERCISE if exercise_id else ORIGIN_FEN
        complete = bool(history_complete) if moves else False
        if fen == START_FEN and not moves and not exercise_id:
            kind = ORIGIN_START
            complete = True
    elif exercise_id:
        raise SparringSessionError("El ejercicio necesita FEN o PGN")
    else:
        fen = START_FEN
        moves = moves_in
        kind = ORIGIN_START
        complete = True if not moves else bool(history_complete)

    return {
        "initial_fen": fen,
        "prior_moves": moves,
        "history_complete": complete,
        "origin": {
            "kind": kind,
            "history_complete": complete,
            "pgn_ply": pgn_ply if pgn_text else None,
            "exercise_version_id": exercise_id,
        },
    }
