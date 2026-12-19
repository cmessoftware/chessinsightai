"""UI-104 — corpus_type and speed_class helpers."""

from __future__ import annotations

import sys
from pathlib import Path

import pytest

SRC_DIR = Path(__file__).resolve().parents[2] / "src"
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))

from modules.game_import.metadata import (
    choose_import_speed_class,
    infer_speed_class_from_headers,
    resolve_corpus_type,
    resolve_display_speed_class,
)


def test_resolve_corpus_personal_always():
    assert resolve_corpus_type("personal", []) == "personal"
    assert resolve_corpus_type(None, []) == "personal"


def test_resolve_corpus_admin_only():
    assert resolve_corpus_type("elite", ["admin"]) == "elite"
    with pytest.raises(ValueError, match="admin-only"):
        resolve_corpus_type("elite", ["basic_gamer"])


def test_infer_speed_bullet_from_timecontrol():
    assert (
        infer_speed_class_from_headers({"TimeControl": "120+2"})
        == "bullet"
    )


def test_infer_speed_rapid_lichess():
    assert (
        infer_speed_class_from_headers({"TimeControl": "900+10"})
        == "rapid"
    )


def test_infer_speed_blitz_when_event_says_rapid():
    assert (
        infer_speed_class_from_headers(
            {
                "Event": "Rated Rapid game",
                "TimeControl": "300+0",
            }
        )
        == "blitz"
    )


def test_infer_speed_classical_lichess():
    assert (
        infer_speed_class_from_headers({"TimeControl": "1500+0"})
        == "classical"
    )


def test_infer_speed_ultrabullet_lichess():
    assert (
        infer_speed_class_from_headers({"TimeControl": "15+0"})
        == "ultrabullet"
    )


def test_infer_speed_daily_from_correspondence_time_control():
    assert (
        infer_speed_class_from_headers({"TimeControl": "1/86400"})
        == "daily"
    )


def test_lichess_acceptance_clocks_are_rapid():
    assert infer_speed_class_from_headers({"TimeControl": "600+0"}) == "rapid"
    assert infer_speed_class_from_headers({"TimeControl": "600+5"}) == "rapid"
    assert infer_speed_class_from_headers({"TimeControl": "900+10"}) == "rapid"


def test_correspondence_import_is_not_ultrabullet():
    assert choose_import_speed_class("correspondence", "15+0") == "daily"
    assert choose_import_speed_class("ultraBullet", "15+0") == "ultrabullet"
    assert resolve_display_speed_class("correspondence", "15+0") == "daily"


def test_rapid_import_is_not_correspondence():
    assert choose_import_speed_class("rapid", "1/86400") == "rapid"
    assert resolve_display_speed_class("rapid", "1/86400") == "rapid"


def test_live_clock_still_wins_inside_live_family():
    assert choose_import_speed_class("rapid", "300+0") == "blitz"
    assert resolve_display_speed_class("rapid", "300+0") == "blitz"
