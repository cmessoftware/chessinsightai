"""Configuración y espera de presentación de Maia (SPAR-22, SPAR-23)."""

from __future__ import annotations

import random

from modules.sparring.sessions import SparringSessionError

THINK_MODES = frozenset({"instant", "fixed_ms", "random_ms"})
THINK_PRESETS = {
    "instant": {"preset": "instant", "mode": "instant", "min_ms": 0, "max_ms": 0},
    "fast": {"preset": "fast", "mode": "random_ms", "min_ms": 600, "max_ms": 1400},
    "normal": {"preset": "normal", "mode": "random_ms", "min_ms": 1800, "max_ms": 4000},
    "slow": {"preset": "slow", "mode": "random_ms", "min_ms": 3500, "max_ms": 7000},
}
DEFAULT_THINK_PRESET = "normal"
MAX_THINK_MS = 15000


def parse_think_time(value) -> dict:
    """Normaliza preset o modo explícito. El valor por defecto es Normal."""
    if value is None or value == "":
        return dict(THINK_PRESETS[DEFAULT_THINK_PRESET])
    if isinstance(value, str):
        preset = value.strip().lower()
        if preset not in THINK_PRESETS:
            raise SparringSessionError("El tiempo de Maia debe ser instant, fast, normal o slow")
        return dict(THINK_PRESETS[preset])
    if not isinstance(value, dict):
        raise SparringSessionError("El tiempo de Maia debe ser un preset o un objeto")
    preset = str(value.get("preset") or "").strip().lower()
    if preset:
        if preset not in THINK_PRESETS:
            raise SparringSessionError("El tiempo de Maia debe ser instant, fast, normal o slow")
        return dict(THINK_PRESETS[preset])
    mode = str(value.get("mode") or "").strip().lower()
    if mode not in THINK_MODES:
        raise SparringSessionError("El modo de tiempo debe ser instant, fixed_ms o random_ms")
    if mode == "instant":
        return {"preset": None, "mode": "instant", "min_ms": 0, "max_ms": 0}
    minimum = _ms(value.get("min_ms"), "min_ms")
    maximum = minimum if mode == "fixed_ms" else _ms(value.get("max_ms"), "max_ms")
    if maximum < minimum:
        raise SparringSessionError("max_ms no puede ser menor que min_ms")
    return {"preset": None, "mode": mode, "min_ms": minimum, "max_ms": maximum}


def presentation_delay_ms(think_time, latency_ms: float, *, rng: random.Random | None = None) -> int:
    """Milisegundos que faltan para mostrar la jugada. Un fallo de Maia no llama a esta función."""
    config = think_time if isinstance(think_time, dict) else parse_think_time(think_time)
    spent = max(0, int(round(latency_ms or 0)))
    if config.get("mode") == "instant":
        return 0
    minimum = int(config.get("min_ms") or 0)
    maximum = int(config.get("max_ms") or minimum)
    if config.get("mode") == "random_ms" and maximum > minimum:
        target = (rng or random.Random()).randint(minimum, maximum)
    else:
        target = minimum
    visible = min(MAX_THINK_MS, max(target, spent))
    return max(0, visible - spent)


def _ms(value, field: str) -> int:
    try:
        number = int(value)
    except (TypeError, ValueError) as exc:
        raise SparringSessionError(f"{field} debe ser un entero") from exc
    if number < 0 or number > MAX_THINK_MS:
        raise SparringSessionError(f"{field} debe estar entre 0 y {MAX_THINK_MS}")
    return number
