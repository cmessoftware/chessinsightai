"""Progress lines while sync or analyze is inside a long game."""

from __future__ import annotations

import logging
import sys
from pathlib import Path

SRC = Path(__file__).resolve().parents[2] / "src"
if str(SRC) not in sys.path:
    sys.path.insert(0, str(SRC))

from chess_statistics.service import ProgressPulse  # noqa: E402


def test_tick_reports_processed_games_and_current_id(caplog) -> None:
    pulse = ProgressPulse(interval_s=10)
    pulse.processed = 12
    pulse.current_id = "AbCdEf12"
    with caplog.at_level(logging.INFO, logger="chess_statistics.service"):
        pulse.tick()
    assert "avance: 12 partidas procesadas (en curso AbCdEf12)" in caplog.text


def test_pulse_thread_stops_without_waiting_the_interval() -> None:
    pulse = ProgressPulse(interval_s=10, emit=lambda _n, _gid: None)
    pulse.start()
    pulse.stop()
    assert pulse._thread is None
