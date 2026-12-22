"""Smoke SPAR-12: proveedor simulado, Maia real, latencia y memoria."""

from __future__ import annotations

import os
import statistics
import threading
import time
from pathlib import Path
from typing import Any

import chess
import psutil

from modules.sparring.maia_adapter import MaiaEngineError, MaiaHumanMoveModel
from modules.sparring.maia_settings import MaiaSettings, load_maia_settings
from modules.sparring.simulated_adapter import SimulatedHumanMoveModel
from modules.sparring.types import PositionContext, SamplingConfig

SMOKE_POSITIONS: tuple[tuple[str, tuple[str, ...]], ...] = (
    (chess.STARTING_FEN, ()),
    (chess.STARTING_FEN, ("e2e4",)),
)


def process_memory_mb() -> dict[str, float]:
    """RSS del proceso actual y de los hijos (lc0 / Maia)."""
    proc = psutil.Process(os.getpid())
    self_rss = proc.memory_info().rss
    child_rss = 0
    for child in proc.children(recursive=True):
        try:
            child_rss += child.memory_info().rss
        except (psutil.Error, OSError):
            continue
    return {
        "rss_self_mb": round(self_rss / (1024 * 1024), 2),
        "rss_children_mb": round(child_rss / (1024 * 1024), 2),
        "rss_total_mb": round((self_rss + child_rss) / (1024 * 1024), 2),
    }


def _percentile(values: list[float], pct: float) -> float:
    if not values:
        return 0.0
    ordered = sorted(values)
    if len(ordered) == 1:
        return ordered[0]
    rank = (len(ordered) - 1) * pct
    low = int(rank)
    high = min(low + 1, len(ordered) - 1)
    weight = rank - low
    return ordered[low] * (1.0 - weight) + ordered[high] * weight


def _legal_choice(model: Any, context: PositionContext, self_rating: int, opponent_rating: int) -> dict[str, Any]:
    started = time.perf_counter()
    prediction = model.predict(
        context,
        self_rating=self_rating,
        opponent_rating=opponent_rating,
    )
    board = chess.Board(context.fen)
    for uci in context.uci_history:
        board.push_uci(uci)
    legal = frozenset(move.uci() for move in board.legal_moves)
    chosen = model.choose_move(prediction, SamplingConfig(mode="best"), legal)
    wall_ms = (time.perf_counter() - started) * 1000.0
    if chosen not in legal:
        raise MaiaEngineError(f"smoke move {chosen!r} is not legal")
    reported = float(prediction.latency_ms or 0.0)
    return {
        "chosen_move": chosen,
        "latency_ms": reported if reported > 0 else wall_ms,
        "model_name": prediction.model_name,
        "model_version": prediction.model_version,
    }


class _PeakMemorySampler:
    """Muestrea RSS mientras el motor hijo sigue vivo."""

    def __init__(self) -> None:
        self.peak_total_mb = process_memory_mb()["rss_total_mb"]
        self.peak_children_mb = 0.0
        self._stop = threading.Event()
        self._thread = threading.Thread(target=self._run, daemon=True)

    def _run(self) -> None:
        while not self._stop.wait(0.02):
            sample = process_memory_mb()
            self.peak_total_mb = max(self.peak_total_mb, sample["rss_total_mb"])
            self.peak_children_mb = max(self.peak_children_mb, sample["rss_children_mb"])

    def __enter__(self) -> "_PeakMemorySampler":
        self._thread.start()
        return self

    def __exit__(self, *args: object) -> None:
        self._stop.set()
        self._thread.join(timeout=1.0)
        sample = process_memory_mb()
        self.peak_total_mb = max(self.peak_total_mb, sample["rss_total_mb"])
        self.peak_children_mb = max(self.peak_children_mb, sample["rss_children_mb"])


def run_model_smoke(
    model: Any,
    *,
    self_rating: int,
    opponent_rating: int,
    samples: int = 5,
) -> dict[str, Any]:
    """Juega posiciones fijas y resume latencia y RSS."""
    before = process_memory_mb()
    latencies: list[float] = []
    moves: list[dict[str, Any]] = []
    count = max(1, samples)
    with _PeakMemorySampler() as sampler:
        for index in range(count):
            fen, history = SMOKE_POSITIONS[index % len(SMOKE_POSITIONS)]
            context = PositionContext(fen=fen, uci_history=history)
            row = _legal_choice(model, context, self_rating, opponent_rating)
            latencies.append(row["latency_ms"])
            moves.append(row)
    after = process_memory_mb()
    peak_total = max(sampler.peak_total_mb, after["rss_total_mb"], before["rss_total_mb"])
    return {
        "provider": getattr(model, "PROVIDER", None) or model.capabilities().model_name,
        "self_rating": self_rating,
        "opponent_rating": opponent_rating,
        "samples": count,
        "moves": [row["chosen_move"] for row in moves],
        "latency_ms": {
            "min": round(min(latencies), 2),
            "median": round(statistics.median(latencies), 2),
            "p95": round(_percentile(latencies, 0.95), 2),
            "max": round(max(latencies), 2),
        },
        "memory_mb": {
            "before": before,
            "after": after,
            "peak_total": peak_total,
            "peak_children": sampler.peak_children_mb,
        },
        "model_name": moves[0]["model_name"],
        "model_version": moves[0]["model_version"],
    }


def simulated_smoke(*, samples: int = 5) -> dict[str, Any]:
    return run_model_smoke(
        SimulatedHumanMoveModel(),
        self_rating=1600,
        opponent_rating=1500,
        samples=samples,
    )


def real_maia_ready(settings: MaiaSettings | None = None, *, elo: int = 1600) -> bool:
    try:
        cfg = settings or load_maia_settings()
    except ValueError:
        return False
    if cfg.provider == "lc0_maia1":
        engine = cfg.lc0_engine_path
        if not engine or not Path(engine).is_file():
            return False
        try:
            weights = cfg.maia1_weights_path(elo)
        except ValueError:
            return False
        return Path(weights).is_file()
    if cfg.provider in ("maia3", "lc0_maia2"):
        try:
            argv = cfg.build_uci_argv()
        except ValueError:
            return False
        binary = Path(argv[0])
        return binary.is_file() or bool(argv[0])
    return False


def real_maia_smoke(
    *,
    elo: int = 1600,
    opponent_rating: int = 1500,
    samples: int = 5,
    settings: MaiaSettings | None = None,
) -> dict[str, Any]:
    cfg = settings or load_maia_settings()
    if not real_maia_ready(cfg, elo=elo):
        raise MaiaEngineError("real Maia checkpoint is not available")
    model = MaiaHumanMoveModel(cfg)
    report = run_model_smoke(
        model,
        self_rating=elo,
        opponent_rating=opponent_rating,
        samples=samples,
    )
    report["provider"] = cfg.provider
    return report
