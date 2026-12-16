"""FEAT-027 — Lichess coach import helpers."""

from __future__ import annotations

import sys
from pathlib import Path

SRC_DIR = Path(__file__).resolve().parents[2] / "src"
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))

from modules.module07.lichess_coach_import import (
    LichessImportCursor,
    effective_player_alias,
    fetch_lichess_batch,
    replace_lichess_username_in_pgn,
)

PGN = """
[Event "Rated Rapid"]
[White "AliceLichess"]
[Black "Bob"]
[Result "1-0"]

1. e4 e5 2. Nf3 Nc6 1-0
"""


def test_replace_alias_white_only():
    out = replace_lichess_username_in_pgn(PGN, "AliceLichess", "MyAlias")
    assert '[White "MyAlias"]' in out
    assert '[Black "Bob"]' in out
    assert "AliceLichess" not in out


def test_effective_alias_ignores_app_login():
    assert (
        effective_player_alias(
            "cmess4401",
            "admin",
            reject_usernames=("admin",),
        )
        is None
    )
    assert effective_player_alias("cmess4401", "MyTag", reject_usernames=("admin",)) == "MyTag"


def test_missing_lichess_user_is_an_error(monkeypatch):
    class _Missing:
        def ensure_user(self, username):
            from chess_statistics.client import LichessClientError

            raise LichessClientError(f"El usuario de Lichess {username} no existe")

        def iter_user_games(self, *args, **kwargs):
            raise AssertionError("no debe descargar partidas")

    monkeypatch.setattr(
        "modules.module07.lichess_coach_import.LichessClient",
        lambda **kwargs: _Missing(),
    )
    try:
        fetch_lichess_batch(
            lichess_username="nadie",
            since=None,
            until=None,
            perf_types=["rapid"],
            batch_size=200,
            cursor=LichessImportCursor(),
            api_token=None,
            player_alias=None,
        )
    except ValueError as exc:
        assert str(exc) == "El usuario de Lichess nadie no existe"
    else:
        raise AssertionError("expected ValueError")


def test_correspondence_slice_drops_a_rapid_game(monkeypatch):
    class _Client:
        def ensure_user(self, username):
            return None

        def iter_user_games(self, *args, **kwargs):
            assert kwargs["perf_type"] == "correspondence"
            yield {
                "id": "rapid1",
                "speed": "rapid",
                "pgn": PGN,
            }
            yield {
                "id": "corr1",
                "speed": "correspondence",
                "pgn": PGN.replace("Rated Rapid", "Rated Correspondence"),
            }

    monkeypatch.setattr(
        "modules.module07.lichess_coach_import.LichessClient",
        lambda **kwargs: _Client(),
    )
    batch = fetch_lichess_batch(
        lichess_username="AliceLichess",
        since=None,
        until=None,
        perf_types=["correspondence"],
        batch_size=20,
        cursor=LichessImportCursor(),
        api_token=None,
        player_alias=None,
    )
    assert batch.fetched_from_lichess == 1
    assert batch.provenance[0]["speed_class"] == "daily"
    assert batch.provenance[0]["lichess_id"] == "corr1"


def test_cursor_roundtrip():
    c = LichessImportCursor(perf_index=2, completed=False)
    restored = LichessImportCursor.from_json(c.to_json())
    assert restored.perf_index == 2
    assert restored.completed is False
