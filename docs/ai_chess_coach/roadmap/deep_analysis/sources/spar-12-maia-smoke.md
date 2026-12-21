# Evidencia smoke · SPAR-12

**Actualizado:** 2026-12-21  
**Rama:** `feature/07_210_spar_12_maia_smoke`  
**Comando:** `python src/scripts/spar_12_maia_smoke.py --samples 5`  
**Proveedor real:** `lc0_maia1` · `C:\chessengines\lc0\lc0.exe` · pesos `maia-1600.pb.gz` y `maia-1800.pb.gz`  
**Aceptación:** spec §4.5 #10. El p95 con y sin humanización queda en SPAR-A2.

Cada muestra abre el motor, pide una jugada legal y lo cierra, igual que el turno en vivo. Las posiciones son startpos y startpos + `e2e4`. La memoria es RSS; el pico de hijos se toma mientras `lc0` sigue vivo.

| Proveedor | Elo | Jugadas | Latencia mediana | p95 | Pico RSS total | Pico RSS hijos |
| --- | --- | --- | --- | --- | --- | --- |
| simulado | 1600 | `a2a3` / `a7a5` | 0,20 ms | 0,33 ms | 32,36 MB | 0 MB |
| `lc0_maia1` | 1600 | `e2e4` / `e7e5` | 103,52 ms | 140,24 ms | 138,08 MB | 104,15 MB |
| `lc0_maia1` | 1800 | `e2e4` / `e7e5` | 96,10 ms | 147,17 ms | 138,31 MB | 104,17 MB |

El proveedor simulado elige la primera jugada legal en orden UCI y no carga red. Maia 1600 y 1800 respondieron jugadas legales en las cinco muestras.
