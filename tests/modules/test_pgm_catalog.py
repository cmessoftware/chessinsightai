"""PGM catalog helpers (FEAT-01)."""

from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "src"))

from modules.pgm.catalog import PGM_MENTOR_GAMES_PAGE_SIZE, infer_gm_color  # noqa: E402


def test_pgm_games_page_size():
    assert PGM_MENTOR_GAMES_PAGE_SIZE == 25


def test_infer_gm_color_white_only():
    side = infer_gm_color("Anand, V.", "Kasparov, G.", slug="Anand", display_name="Viswanathan Anand")
    assert side == "white"


def test_infer_gm_color_black_only():
    side = infer_gm_color("Fischer, R.", "Spassky, B.", slug="Spassky", display_name="Boris Spassky")
    assert side == "black"


def test_infer_gm_color_fischer_slug():
    side = infer_gm_color("Boris Spassky", "Robert James Fischer", slug="Fischer", display_name="Robert James Fischer")
    assert side == "black"