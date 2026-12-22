# Issues · Sparring Maia servidor (CI-SPAR-01)

**Estado:** Planificación activa. SPAR-01 y SPAR-02 están en `main` (#326, #327). SPAR-03 está en #335. SPAR-04 está en `feature/07_204_spar_04_sessions`. SPAR-05 está en `feature/07_205_spar_05_session_moves`. SPAR-06 está en `feature/07_206_spar_06_bot_turn`. SPAR-07 quedó verificado en `feature/07_207_spar_07_finish`. SPAR-08 quedó verificado en `feature/11_200_sparring_board_ui`. SPAR-09 quedó verificado en `feature/07_208_spar_09_post_analysis`. SPAR-10 quedó verificado en `feature/11_202_spar_10_review`. SPAR-11 quedó verificado en `feature/07_209_spar_11_outbox`. SPAR-12 quedó verificado en `feature/07_210_spar_12_maia_smoke`. SPAR-13 quedó verificado en `feature/07_211_spar_13_continue`. SPAR-14 quedó verificado en `feature/07_212_spar_14_modes`. SPAR-27 quedó verificado en `feature/07_213_spar_27_adjourn`. SPAR-22 quedó verificado en `feature/11_214_spar_22_think_config`. SPAR-23 quedó verificado en `feature/07_215_spar_23_display_delay`.
**Actualizado:** 2026-12-21  

**Spec origen:** [spec_sparring_maia_stockfish_unificado.md](../../spec_sparring_maia_stockfish_unificado.md) [§4 CI-SPAR-01 BASE](../../spec_sparring_maia_stockfish_unificado.md#4-ci-spar-01--sparring-base) · [mapa SPAR-*](../../spec_sparring_maia_stockfish_unificado.md#10-mapa-de-implementación-spar)  
**Arquitectura:** [architecture-sparring-maia-module.md](./architecture-sparring-maia-module.md) · [architecture-shared-analysis-platform.md](./architecture-shared-analysis-platform.md)  
**Plan previo (tabla corta):** [issues-plan-implementacion-sparring-maia.md](./issues-plan-implementacion-sparring-maia.md) — IDs **[SPAR-*](../../spec_sparring_maia_stockfish_unificado.md#10-mapa-de-implementación-spar)** conservados; este doc es el tracker detallado.

**Estrategia (vigente):** MVP **sparring en vivo** contra **Maia-3** UCI ([maia3](https://github.com/CSSLab/maia3)); adaptador `HumanMoveModel`; fallback Lc0+Maia-2 solo si `MAIA_PROVIDER=lc0_maia2`. **Stockfish solo después** de `finish` (job async, procedencia `sparring`). Sin SF corrigiendo jugadas Maia en vivo; sin LLM. Reutilizar cola/jobs y contrato `EngineAnalysis`. Ejercicios (§5), instructor PRO (§6) y progreso (§7) en planes separados.

**Superficie código esperada:** router `sparring`, adaptador Maia, tablas `SparringSession` / `SparringMove` / `ModelPrediction`, worker turno bot, UI tablero + configuración sesión, integración análisis post-partida (`module07` o cola unificada), eventos outbox.

**Ramas:** `feature/07_2xx_*` API/worker/Maia · `feature/11_2xx_*` UI sparring ([roadmap-branches.mdc](../../../../.cursor/rules/roadmap-branches.mdc)).

---

## Análisis spec · Maia servidor y humanización

| Tema | Qué dice la spec hoy | Gap |
| --- | --- | --- |
| **Inferencia bot** | `predict` + `choose_move`; `ModelPrediction.latency`; fallo Maia → pausa, no consumir reloj alumno por infra (§3.1, §4.5 #4) | OK para MVP técnico; no define **presentación** humana de la jugada |
| **Tiempo por jugada** | `SparringMove.elapsed_ms`, `clock_state`; `time_control` en sesión (§4.3) | Reloj de partida sí; **no** hay política de «pensamiento» del bot antes de mover la pieza |
| **UI sparring** | Configuración, tablero, revisión; nivel solicitado/efectivo (§4.4) | Falta configuración **estilo Lucas Chess** (retardo fijo / aleatorio / presets) |
| **Worker [SPAR-06](../../spec_sparring_maia_stockfish_unificado.md#spar-06)** | Latencia, timeout, pausa (plan previo) | Mide latencia real; **no** expone `think_delay_ms` al cliente ni en snapshot |

**Conclusión:** la spec cubre **Maia servidor + idempotencia + SF posterior**; **no** incluye humanizar el tiempo de respuesta del bot. Referencia producto: en **Lucas Chess** (motor oponente) se configura tiempo de reflexión simulado (fijo o rango aleatorio), independiente de que el motor ya haya calculado. ChessInsight lo modela en **SPAR-22…SPAR-26** (esta tabla). Esos IDs no son los SPAR-16…21 del [plan de implementación](./issues-plan-implementacion-sparring-maia.md), que siguen siendo tutor, antiimpulsividad y reentrenamiento.

---

## Catálogo sparring (backend, worker, UI)

<!-- Tablas HTML: Markdown Preview Enhanced rompe pipe tables con celdas largas. -->

<table>
<thead>
<tr><th>Tipo-Id</th><th>IdRel</th><th>Descripción</th><th>Estado</th><th>Comentarios</th></tr>
</thead>
<tbody>
<tr><td><a href="../../spec_sparring_maia_stockfish_unificado.md#spar-01">SPAR-01</a></td><td></td><td>OpenSpec: binario Maia, pesos, licencias, variables <code>MAIA_*</code> / GPU opcional</td><td>✅ Done</td><td>Mergeado en <a href="https://github.com/cmessoftware/chessinsightai/pull/326">#326</a>. Runbook y <code>maia_settings.py</code></td></tr>
<tr><td><a href="../../spec_sparring_maia_stockfish_unificado.md#spar-02">SPAR-02</a></td><td></td><td>Migraciones <code>SparringSession</code>, <code>SparringMove</code>, <code>ModelPrediction</code> (<a href="../../spec_sparring_maia_stockfish_unificado.md#43-datos-y-api">§4.3</a>)</td><td>✅ Done</td><td>Mergeado en <a href="https://github.com/cmessoftware/chessinsightai/pull/327">#327</a>. La migración revisa <code>20261203_000001</code></td></tr>
<tr><td><a href="../../spec_sparring_maia_stockfish_unificado.md#spar-03">SPAR-03</a></td><td><a href="../../spec_sparring_maia_stockfish_unificado.md#spar-01">SPAR-01</a></td><td>Adaptador Maia-3: UCI (<code>maia3-5m</code> / <code>python -m maia3.uci</code>), opciones <code>Elo</code>/<code>SelfElo</code>/<code>OppoElo</code>, <code>--use-uci-history</code>, cache key con historial</td><td>🔄 WIP</td><td>Reaplicado desde #205 en <code>feature/07_203_spar_03_maia_reapply</code> sobre el <code>main</code> de #327. Adaptador UCI, presets −100/0/+100 y cache key con historial</td></tr>
<tr><td><a href="../../spec_sparring_maia_stockfish_unificado.md#spar-04">SPAR-04</a></td><td><a href="../../spec_sparring_maia_stockfish_unificado.md#spar-02">SPAR-02</a></td><td>API: <code>POST/GET /sparring/sessions</code>, estados <code>created→active→finished</code></td><td>🔄 WIP</td><td><code>POST/GET /api/v1/sparring/sessions</code> y <code>POST .../start</code> pasan de created a active. Solo el dueño lee la sesión. El cierre queda en SPAR-07. <code>feature/07_204_spar_04_sessions</code></td></tr>
<tr><td><a href="../../spec_sparring_maia_stockfish_unificado.md#spar-05">SPAR-05</a></td><td><a href="../../spec_sparring_maia_stockfish_unificado.md#spar-04">SPAR-04</a></td><td>API moves: <code>expected_ply</code> + <code>request_id</code>; unicidad <code>(session_id, ply)</code></td><td>🔄 WIP</td><td><code>POST /api/v1/sparring/sessions/{id}/moves</code>. Reintento con el mismo <code>request_id</code> no duplica el ply. Un ply tardío responde 409. El turno del bot queda en SPAR-06. <code>feature/07_205_spar_05_session_moves</code></td></tr>
<tr><td><a href="../../spec_sparring_maia_stockfish_unificado.md#spar-06">SPAR-06</a></td><td><a href="../../spec_sparring_maia_stockfish_unificado.md#spar-03">SPAR-03</a></td><td>Worker turno bot: latencia real, timeout, pausa si falla Maia (sin sustituto SF)</td><td>🔄 WIP</td><td>Tras el start o la jugada humana, el bot responde y guarda <code>ModelPrediction.latency_ms</code>. Si Maia falla o supera el timeout, la sesión pasa a paused. <code>feature/07_206_spar_06_bot_turn</code></td></tr>
<tr><td><a href="../../spec_sparring_maia_stockfish_unificado.md#spar-07">SPAR-07</a></td><td><a href="../../spec_sparring_maia_stockfish_unificado.md#spar-05">SPAR-05</a></td><td><code>finish</code> / abandono / reloj: reglas chess.js + terminación registrada</td><td>✅ Done</td><td><code>POST /api/v1/sparring/sessions/{id}/finish</code> cierra por abandono o resignación. Mate, tablas y reloj de servidor quedan registrados. Verificado en vivo. <code>feature/07_207_spar_07_finish</code></td></tr>
<tr><td><a href="../../spec_sparring_maia_stockfish_unificado.md#spar-08">SPAR-08</a></td><td><a href="../../spec_sparring_maia_stockfish_unificado.md#spar-07">SPAR-07</a></td><td>UI: configuración (color, nivel, modo, ritmo opcional); tablero = <strong>reutilizar Coach</strong> (<code>ChessinsightBoard</code>, layout <code>CoachStudyWorkspace</code>, sin eval en vivo; <a href="../../spec_sparring_maia_stockfish_unificado.md#441-paridad-visual-con-coach-tablero-compartido">§4.4.1</a>)</td><td>✅ Done</td><td><code>/coach/sparring</code> configura color, red Maia 1600 o 1800, modo y ritmo. El rango previsto es 1100–1900 de 100 en 100. El tablero reutiliza <code>CoachStudyWorkspace</code> sin evaluación en vivo. Verificado en vivo. <code>feature/11_200_sparring_board_ui</code></td></tr>
<tr><td><a href="../../spec_sparring_maia_stockfish_unificado.md#spar-09">SPAR-09</a></td><td><a href="../../spec_sparring_maia_stockfish_unificado.md#spar-07">SPAR-07</a></td><td>Job post-sesión Stockfish: <code>POST .../analysis</code> idempotente, procedencia sparring</td><td>✅ Done</td><td><code>POST/GET /api/v1/sparring/sessions/{id}/analysis</code>. Solo sesión terminada. El segundo POST reusa el mismo job. La partida queda con <code>source=sparring</code> y perfil liviano depth 8 / multipv 1. Verificado en vivo. <code>feature/07_208_spar_09_post_analysis</code></td></tr>
<tr><td><a href="../../spec_sparring_maia_stockfish_unificado.md#spar-10">SPAR-10</a></td><td><a href="../../spec_sparring_maia_stockfish_unificado.md#spar-09">SPAR-09</a></td><td>UI revisión: enlace análisis Coach / decisiones post-partida</td><td>✅ Done</td><td>Al terminar, la pantalla pide el análisis y, cuando el job termina, abre <code>/coach/games/{id}/analysis</code>. El ritmo incluye 10+5. Verificado en vivo. <code>feature/11_202_spar_10_review</code></td></tr>
<tr><td><a href="../../spec_sparring_maia_stockfish_unificado.md#spar-11">SPAR-11</a></td><td><a href="../../spec_sparring_maia_stockfish_unificado.md#spar-04">SPAR-04</a></td><td>Eventos outbox: <code>sparring.session_*</code>, <code>analysis.completed</code></td><td>✅ Done</td><td><code>outbox_events</code> guarda <code>sparring.session_started</code>, <code>sparring.move_committed</code>, <code>sparring.session_finished</code> y <code>analysis.completed</code> con schema 1. El mismo ply o cierre no duplica el evento. Verificado en vivo. <code>feature/07_209_spar_11_outbox</code></td></tr>
<tr><td><a href="../../spec_sparring_maia_stockfish_unificado.md#spar-12">SPAR-12</a></td><td><a href="../../spec_sparring_maia_stockfish_unificado.md#spar-06">SPAR-06</a></td><td>Proveedor simulado + smoke Maia real; medir latencia/memoria</td><td>✅ Done</td><td>El smoke cubre el proveedor simulado y Maia-1 1600/1800. Latencia p95 local 140 ms y 147 ms; pico RSS de <code>lc0</code> unos 104 MB. Evidencia en <code>spar-12-maia-smoke.md</code>. Verificado en vivo. <code>feature/07_210_spar_12_maia_smoke</code></td></tr>
<tr><td><a href="../../spec_sparring_maia_stockfish_unificado.md#spar-13">SPAR-13</a></td><td><a href="../../spec_sparring_maia_stockfish_unificado.md#spar-08">SPAR-08</a></td><td>Continuar desde FEN/PGN/ejercicio (origen en metadata, sesión nueva)</td><td>✅ Done</td><td><code>POST /sessions</code> acepta FEN, PGN con ply y ejercicio. Cada continuación crea una sesión nueva y guarda el origen. Una FEN sola marca historia incompleta. Verificado en vivo. <code>feature/07_211_spar_13_continue</code></td></tr>
<tr><td><a href="../../spec_sparring_maia_stockfish_unificado.md#spar-14">SPAR-14</a></td><td><a href="../../spec_sparring_maia_stockfish_unificado.md#spar-09">SPAR-09</a></td><td>Modos conversión / resistencia / plan versionado</td><td>✅ Done</td><td>La sesión acepta conversión, resistencia y plan. Conversión y resistencia piden FEN, PGN o ejercicio y analizan alumno y rival por separado. El plan guarda <code>plan_version_id</code> y no se corrige solo. Verificado. <code>feature/07_212_spar_14_modes</code></td></tr>
<tr><td><a href="../../spec_sparring_maia_stockfish_unificado.md#spar-15">SPAR-15</a></td><td>DEEP-11</td><td>(Opcional) Lc0 en críticas del análisis post-sparring</td><td>⬜ Todo</td><td><a href="./issues-plan-implementacion-analisis-profundo.md">DEEP-08…12</a></td></tr>
<tr><td>SPAR-27</td><td>SPAR-07</td><td>Suspender (adjourn) una partida sin ritmo y retomarla después</td><td>✅ Done</td><td><code>POST /sessions/{id}/adjourn</code> deja la sesión en pausa con <code>pause_reason=adjourn</code>. El botón Suspender solo aparece sin reloj. Al pulsarlo, el tablero se cierra y se puede usar el resto de ChessDash. <code>GET /sessions</code> lista las suspendidas y Retomar las reactiva. Una partida con ritmo responde 422. <code>feature/07_213_spar_27_adjourn</code></td></tr>
</tbody>
</table>

## Humanización tiempo de jugada Maia (estilo Lucas Chess)

<table>
<thead>
<tr><th>Tipo-Id</th><th>IdRel</th><th>Descripción</th><th>Estado</th><th>Comentarios</th></tr>
</thead>
<tbody>
<tr><td>SPAR-22</td><td>SPAR-08</td><td><strong>Config «tiempo de reflexión» del bot</strong> en UI nueva partida sparring: <code>instant</code> · <code>fixed_ms</code> · <code>random_ms</code> [min,max] · presets (p. ej. Rápido / Normal / Lento, equivalente Lucas Chess). Persistir en <code>model_config_snapshot</code> / JSON de sesión.</td><td>✅ Done</td><td>La nueva partida ofrece Instantáneo, Rápido, Normal y Lento. La sesión guarda preset, modo y rango en <code>think_time</code>. El valor por defecto es Normal. Un rango inválido responde 422. Verificado en vivo. <code>feature/11_214_spar_22_think_config</code></td></tr>
<tr><td>SPAR-23</td><td>SPAR-06</td><td><strong>Orquestación servidor:</strong> calcular jugada Maia en cuanto toca al bot; responder API con UCI + <code>model_latency_ms</code>; aplicar <code>display_delay_ms = f(config, latency)</code> (p. ej. <code>max(config_min, latency + jitter)</code> con tope). Cliente recibe jugada solo tras ventana de presentación acordada o recibe ambos timestamps para animar localmente.</td><td>✅ Done</td><td>Tras calcular, la API espera el rango de <code>think_time</code> menos la latencia real y responde con <code>model_latency_ms</code> y <code>display_delay_ms</code>. Instantáneo no espera. Si Maia falla, no hay espera artificial. El reloj del alumno arranca cuando la jugada ya se puede mostrar. Verificado en vivo con Maia-1: Rápido tardó 889 ms y contestó <code>e7e5</code>. <code>feature/07_215_spar_23_display_delay</code></td></tr>
<tr><td>SPAR-24</td><td>SPAR-22</td><td><strong>UI tablero:</strong> indicador «Maia está pensando…» durante delay; animación de pieza al expirar; opción desactivar humanización (torneo / análisis rápido). Tests: delay 0 vs 2–5 s no bloquea commit idempotente del ply.</td><td>⬜ Todo</td><td><code>feature/11_201_sparring_bot_think_delay</code></td></tr>
<tr><td>SPAR-25</td><td>SPAR-07</td><td><strong>Reloj sparring:</strong> si hay <code>time_control</code>, descontar tiempo de reflexión del <strong>reloj del bot</strong> (no del humano); modo «práctica sin reloj» ignora descuento. Registrar en <code>SparringMove.elapsed_ms</code> tiempo visible + latencia modelo por separado si hace falta auditoría.</td><td>⬜ Todo</td><td>Alinear con Lucas Chess cuando hay reloj simétrico</td></tr>
<tr><td>SPAR-26</td><td>SPAR-23</td><td><strong>Perfil avanzado (P2):</strong> delay proporcional al ritmo de sesión (blitz vs rapid) o a complejidad heurística (captura vs quiet move); documentar límites; default off en MVP.</td><td>⬜ Todo</td><td>Solo tras SPAR-22…24 con HITL</td></tr>
</tbody>
</table>

## Reentrenar errores propios con relojes originales

La humanización del tiempo de Maia es SPAR-22…26. SPAR-21 sigue siendo el reentrenamiento de [§4.10](../../spec_sparring_maia_stockfish_unificado.md#410-reentrenar-errores-propios-con-maia-y-relojes-originales-base-posterior-al-mvp-core), el mismo ID que en el plan de implementación.

<table>
<thead>
<tr><th>Tipo-Id</th><th>IdRel</th><th>Descripción</th><th>Estado</th><th>Comentarios</th></tr>
</thead>
<tbody>
<tr><td><a href="../../spec_sparring_maia_stockfish_unificado.md#410-reentrenar-errores-propios-con-maia-y-relojes-originales-base-posterior-al-mvp-core">SPAR-21</a></td><td><a href="../../spec_sparring_maia_stockfish_unificado.md#spar-13">SPAR-13</a> / SPAR-07 / SPAR-09 / SPAR-10</td><td>Reentrenar una decisión propia contra Maia conservando los relojes del punto de inicio. Una 15+10 puede retomarse en 03:21 y 06:48 con su +10, no con 15 minutos nuevos.</td><td>⬜ Todo</td><td>Selección Stockfish de errores, retroceso de 2–4 decisiones propias y sesión nueva por intento. <code>[%clk]</code> se lee del prefijo anterior a la decisión, sin sumar el incremento dos veces. Reloj ausente, manual o estimado queda identificado y no se presenta como exacto. Maia sigue como rival; tutor y antiimpulsividad, si se activan, son independientes y no muestran la solución durante el intento autónomo. Preset: derrotas rapid estándar. Chess960 excluido. Aceptación y fixtures: spec §4.10.5. No implementado.</td></tr>
</tbody>
</table>

## Infra y aceptación (recordatorio)

<table>
<thead>
<tr><th>Tipo-Id</th><th>IdRel</th><th>Descripción</th><th>Estado</th><th>Comentarios</th></tr>
</thead>
<tbody>
<tr><td><a href="../../spec_sparring_maia_stockfish_unificado.md#spar-a1">SPAR-A1</a></td><td><a href="../../spec_sparring_maia_stockfish_unificado.md#spar-09">SPAR-09</a></td><td>Dependencia: pipeline Stockfish servidor estable (job partida o críticas persistido)</td><td>⬜ Todo</td><td>Bloqueante <a href="../../spec_sparring_maia_stockfish_unificado.md#spar-09">SPAR-09</a></td></tr>
<tr><td><a href="../../spec_sparring_maia_stockfish_unificado.md#spar-a2">SPAR-A2</a></td><td><a href="../../spec_sparring_maia_stockfish_unificado.md#spar-12">SPAR-12</a></td><td>Criterio aceptación #10: latencia p95 documentada con y sin humanización</td><td>⬜ Todo</td><td><a href="../../spec_sparring_maia_stockfish_unificado.md#45-aceptación-spar">§4.5</a></td></tr>
</tbody>
</table>

### Resumen backlog

<table>
<thead>
<tr><th>Estado</th><th>IDs</th></tr>
</thead>
<tbody>
<tr><td>✅ Done</td><td>SPAR-01, SPAR-02, SPAR-07, SPAR-08, SPAR-09, SPAR-10, SPAR-11, SPAR-12, SPAR-13, SPAR-14, SPAR-22, SPAR-23, SPAR-27</td></tr>
<tr><td>🔄 WIP</td><td>SPAR-03, SPAR-04, SPAR-05, SPAR-06</td></tr>
<tr><td>⬜ Todo</td><td>SPAR-15, SPAR-21, SPAR-24…26, SPAR-A1, SPAR-A2</td></tr>
</tbody>
</table>

**Orden sugerido (MVP sparring):** SPAR-01 y SPAR-02 ya en `main`. Seguir con SPAR-03 → SPAR-04 → SPAR-05 → SPAR-06 → **SPAR-22 → SPAR-23 → SPAR-24** (humanización en la misma entrega UI que SPAR-08) → SPAR-07 → SPAR-08 → SPAR-09 → SPAR-10 → SPAR-11 → SPAR-12 → SPAR-25 (si hay reloj en MVP) → SPAR-13.

**Después del MVP:** SPAR-14 → SPAR-15 → SPAR-26. SPAR-21 puede seguir a SPAR-13/09/10 sin esperar la humanización ni el tutor.

**Nota Lucas Chess:** configuración de «tiempo por movimiento» del motor oponente es referencia UX; implementación ChessInsight vía **SPAR-22/23/24** (config + delay de presentación + tablero), sin usar Stockfish ni eval en vivo durante el sparring.
