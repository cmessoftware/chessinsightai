"""SPAR-12: smoke del proveedor simulado y de Maia real, con latencia y memoria."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "src"
if str(SRC) not in sys.path:
    sys.path.insert(0, str(SRC))

from modules.sparring.maia_adapter import MaiaEngineError  # noqa: E402
from modules.sparring.smoke import (  # noqa: E402
    real_maia_ready,
    real_maia_smoke,
    simulated_smoke,
)


def main() -> int:
    parser = argparse.ArgumentParser(description="SPAR-12 smoke Maia")
    parser.add_argument("--samples", type=int, default=5)
    parser.add_argument("--elo", type=int, action="append", dest="elos")
    parser.add_argument("--skip-real", action="store_true")
    args = parser.parse_args()
    elos = args.elos or [1600, 1800]

    report: dict[str, object] = {"simulated": simulated_smoke(samples=args.samples)}
    real_reports = []
    if not args.skip_real:
        for elo in elos:
            if not real_maia_ready(elo=elo):
                real_reports.append({"elo": elo, "skipped": True, "reason": "checkpoint missing"})
                continue
            try:
                real_reports.append(real_maia_smoke(elo=elo, samples=args.samples))
            except MaiaEngineError as exc:
                real_reports.append({"elo": elo, "error": str(exc)})
    report["real"] = real_reports
    print(json.dumps(report, indent=2))
    if any(item.get("error") for item in real_reports):
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
