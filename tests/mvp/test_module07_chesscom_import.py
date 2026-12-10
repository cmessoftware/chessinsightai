"""FEAT-028 — Chess.com coach import helpers."""

from __future__ import annotations

import sys
from pathlib import Path

SRC_DIR = Path(__file__).resolve().parents[2] / "src"
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))

from modules.module07.chesscom_coach_import import (
    CHESSCOM_PERF_TYPES,
    ChessComImportCursor,
    fetch_chesscom_batch,
)

PGN = """
[Event "Live Chess"]
[White "AliceCom"]
[Black "Bob"]
[Result "1-0"]

1. e4 e5 2. Nf3 Nc6 1-0
"""


class _FakeClient:
    def __init__(self, games, *, missing=False):
        self._games = games
        self.missing = missing

    def ensure_player(self, username):
        if self.missing:
            from chess_statistics.chesscom_client import ChessComClientError

            raise ChessComClientError(f"El usuario de Chess.com {username} no existe")

    def iter_user_games(self, username, *args, **kwargs):
        self.ensure_player(username)
        yield from self._games


def test_chesscom_perf_defaults():
    assert "bullet" in CHESSCOM_PERF_TYPES
    assert "daily" in CHESSCOM_PERF_TYPES


def test_fetch_batch_parses_games(monkeypatch):
    game = {
        "pgn": PGN.strip(),
        "external_game_id": "999",
        "speed": "rapid",
        "perf": "rapid",
    }
    monkeypatch.setattr(
        "modules.module07.chesscom_coach_import.ChessComClient",
        lambda: _FakeClient([game]),
    )
    batch = fetch_chesscom_batch(
        chesscom_username="AliceCom",
        since=None,
        until=None,
        perf_types=["rapid"],
        batch_size=200,
        cursor=ChessComImportCursor(),
        player_alias=None,
    )
    assert batch.fetched_from_chesscom == 1
    assert len(batch.parsed_games) == 1
    assert batch.provenance[0]["chesscom_id"] == "999"


def test_missing_chesscom_user_is_an_error(monkeypatch):
    monkeypatch.setattr(
        "modules.module07.chesscom_coach_import.ChessComClient",
        lambda: _FakeClient([], missing=True),
    )
    try:
        fetch_chesscom_batch(
            chesscom_username="nadie",
            since=None,
            until=None,
            perf_types=["rapid"],
            batch_size=200,
            cursor=ChessComImportCursor(),
            player_alias=None,
        )
    except ValueError as exc:
        assert str(exc) == "El usuario de Chess.com nadie no existe"
    else:
        raise AssertionError("expected ValueError")
