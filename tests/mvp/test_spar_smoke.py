"""SPAR-12 — proveedor simulado y smoke Maia real."""

from __future__ import annotations

import sys
from pathlib import Path

import chess
import pytest

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "src"
if str(SRC) not in sys.path:
    sys.path.insert(0, str(SRC))

from modules.sparring.maia_settings import MaiaSettings  # noqa: E402
from modules.sparring.smoke import (  # noqa: E402
    real_maia_ready,
    real_maia_smoke,
    simulated_smoke,
)
from modules.sparring.simulated_adapter import SimulatedHumanMoveModel  # noqa: E402
from modules.sparring.types import PositionContext, SamplingConfig  # noqa: E402


def test_simulated_provider_smoke_reports_latency_and_memory():
    report = simulated_smoke(samples=4)
    assert report["samples"] == 4
    assert report["latency_ms"]["max"] >= 0
    assert report["memory_mb"]["peak_total"] > 0
    board = chess.Board()
    legal_start = {move.uci() for move in board.legal_moves}
    board.push_uci("e2e4")
    legal_after = {move.uci() for move in board.legal_moves}
    assert report["moves"][0] in legal_start
    assert report["moves"][1] in legal_after


def test_simulated_provider_stays_deterministic():
    model = SimulatedHumanMoveModel()
    ctx = PositionContext(fen=chess.STARTING_FEN, uci_history=())
    first = model.predict(ctx, self_rating=1600, opponent_rating=1500)
    second = model.predict(ctx, self_rating=1600, opponent_rating=1500)
    legal = frozenset(move.uci() for move in chess.Board().legal_moves)
    assert first.chosen_move == second.chosen_move
    assert model.choose_move(first, SamplingConfig(), legal) == first.chosen_move


def _local_maia1_settings() -> MaiaSettings | None:
    engine = Path(r"C:\chessengines\lc0\lc0.exe")
    weights_dir = Path(r"C:\chessengines\maia")
    if not engine.is_file() or not (weights_dir / "maia-1600.pb.gz").is_file():
        return None
    return MaiaSettings(
        provider="lc0_maia1",
        maia3_cmd="maia3-5m",
        maia3_model=None,
        maia3_python=None,
        maia3_module=None,
        default_elo=1600,
        device="cpu",
        use_uci_history=True,
        extra_args=(),
        move_timeout_sec=60.0,
        lc0_engine_path=str(engine),
        lc0_weights_dir=str(weights_dir),
    )


@pytest.mark.skipif(_local_maia1_settings() is None, reason="Maia-1 checkpoint local ausente")
def test_real_maia_smoke_returns_legal_move_and_metrics():
    settings = _local_maia1_settings()
    assert settings is not None
    assert real_maia_ready(settings, elo=1600)
    report = real_maia_smoke(elo=1600, samples=2, settings=settings)
    assert report["provider"] == "lc0_maia1"
    assert report["samples"] == 2
    assert report["latency_ms"]["median"] > 0
    assert report["memory_mb"]["peak_total"] > 0
    assert report["memory_mb"]["peak_children"] > 0
    board = chess.Board()
    assert report["moves"][0] in {move.uci() for move in board.legal_moves}
    board.push_uci("e2e4")
    assert report["moves"][1] in {move.uci() for move in board.legal_moves}
