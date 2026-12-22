# Issues · Plan de implementación — Sparring Maia (CI-SPAR-01)

**Estado:** Planificación activa. SPAR-01 y SPAR-02 están en `main` (#326, #327). SPAR-03 está en #335. SPAR-04, SPAR-05 y SPAR-06 están en sus ramas. SPAR-07 quedó verificado en `feature/07_207_spar_07_finish`. SPAR-08 quedó verificado en `feature/11_200_sparring_board_ui`. SPAR-09 quedó verificado en `feature/07_208_spar_09_post_analysis`. SPAR-10 quedó verificado en `feature/11_202_spar_10_review`. SPAR-11 quedó verificado en `feature/07_209_spar_11_outbox`. SPAR-12 quedó verificado en `feature/07_210_spar_12_maia_smoke`. SPAR-13 quedó verificado en `feature/07_211_spar_13_continue`. SPAR-14 quedó verificado en `feature/07_212_spar_14_modes`. SPAR-27 quedó verificado en `feature/07_213_spar_27_adjourn`. SPAR-22 quedó verificado en `feature/11_214_spar_22_think_config`. SPAR-23 quedó verificado en `feature/07_215_spar_23_display_delay`.  
**Actualizado:** 2026-12-21
**Spec:** [spec_sparring_maia_stockfish_unificado.md](../../spec_sparring_maia_stockfish_unificado.md) §4 (BASE sparring)  
**Arquitectura:** [architecture-sparring-maia-module.md](./architecture-sparring-maia-module.md) · [architecture-shared-analysis-platform.md](./architecture-shared-analysis-platform.md)

**Estrategia (núcleo MVP):** MVP **solo sparring en vivo** (Maia servidor) + **Stockfish después** del `finish` (job async, procedencia `sparring`); sin SF corrigiendo jugadas Maia; sin LLM. Reutilizar cola/jobs y contrato `EngineAnalysis` de la plataforma compartida. Ejercicios (§5), instructor PRO (§6) y métricas (§7) **fuera** de este plan salvo hooks de eventos. Ramas: `feature/07_*` API/worker/Maia, `feature/11_*` UI tablero sparring.

**Superficie código esperada:** nuevo router `sparring` (o módulo Coach), adaptador Maia UCI, tablas sesión/movimiento, integración `module07` para análisis post-partida, componentes React tablero + config, eventos outbox.

**Precondiciones:** Auth estable; tablero Coach reutilizable (`ChessinsightBoard`, `CoachStudyWorkspace`); worker Stockfish de partidas ya en `module07`; decisión deploy Maia-3 documentada en SPAR-01.

## Estado frente a `main` (2026-12-18)

`origin/main` incluye SPAR-01 (#326) y SPAR-02 (#327): OpenSpec Maia-3, `maia_settings.py`, modelos y migración `20261028_000001`. SPAR-03 está en #335. SPAR-04, SPAR-05 y SPAR-06 están en sus ramas. SPAR-07 quedó en `feature/07_207_spar_07_finish`. Esta rama, `feature/11_200_sparring_board_ui`, agrega la pantalla de sparring.

| PR | Rama | Base del PR | Commits detrás de `main` | Qué aporta |
| --- | --- | --- | --- | --- |
| [#201](https://github.com/cmessoftware/chessinsightai/pull/201) | `feature/07_201_spar_01_maia_openspec` | `main` | 453 | SPAR-01: OpenSpec, `maia_settings.py`, runbook Windows |
| [#202](https://github.com/cmessoftware/chessinsightai/pull/202) | `feature/07_200_sparring_schema` | rama de #201 | 453 | SPAR-02: modelos y migración `20261028_000001` |
| [#205](https://github.com/cmessoftware/chessinsightai/pull/205) | `feature/07_203_spar_03_maia_adapter` | rama de #202 | 453 | SPAR-03: adaptador UCI + simulado |
| [#206](https://github.com/cmessoftware/chessinsightai/pull/206) | `feature/11_068_sparring_nav_status` | rama de #205 | 453 | FEAT-069 parcial: `GET /api/v1/sparring/status`, subnav y `CoachSparringPage` |
| [#200](https://github.com/cmessoftware/chessinsightai/pull/200) | `docs/draft-ejercicios-estrategicos-sparring` | `main` | 459 | Borrador de ejercicios posteriores al sparring (+165 líneas en la spec). Aparte del MVP servidor |

Los PRs se cerraron sin merge. La retoma trae solo el código de producto, sin `VERSION`, `README.md` ni el tracker de pedagogía de octubre que arrastraba #206. La migración de SPAR-02 tiene que revisar `20261203_000001` (`mental_reviews`), no `20261019_000001`. Los puntos calientes al reaplicar son `database_models.py`, `main.py`, `App.tsx` y `CoachSubNav.jsx`.

**Siguiente entrega:** SPAR-15, Lc0 opcional en críticas post-sparring. SPAR-14 quedó verificado. El status de FEAT-069 sigue aparte. #200 queda cerrado.

Los IDs SPAR-16…21 de este plan son los de la spec (§4.7 tutor, §4.8 antiimpulsividad, §4.9 conceptos, §4.10 reentrenamiento). La humanización del tiempo de Maia vive en el [mini plan servidor](./issues-sparring-maia-server-mini-plan.md) como SPAR-22…26.

---

## Catálogo de entregas (MVP sparring)

<table>
<thead>
<tr><th>Tipo-Id</th><th>IdRel</th><th>Descripción</th><th>Estado</th><th>Comentarios</th></tr>
</thead>
<tbody>
<tr><td>SPAR-01</td><td></td><td>OpenSpec: binario Maia, pesos, licencias, variables <code>MAIA_*</code> / GPU opcional</td><td>✅ Done</td><td>Mergeado en #326. Runbook y <code>maia_settings.py</code></td></tr>
<tr><td>SPAR-02</td><td></td><td>Migraciones <code>SparringSession</code>, <code>SparringMove</code>, <code>ModelPrediction</code> (campos spec §4.3)</td><td>✅ Done</td><td>Mergeado en #327. <code>down_revision</code> es <code>20261203_000001</code></td></tr>
<tr><td>SPAR-03</td><td>SPAR-01</td><td>Adaptador Maia servidor: UCI, presets nivel (−100/0/+100), cache key con historial</td><td>🔄 WIP</td><td>Reaplicado en <code>feature/07_203_spar_03_maia_reapply</code>: <code>maia_adapter.py</code>, simulado, presets y cache key con historial</td></tr>
<tr><td>SPAR-04</td><td>SPAR-02</td><td>API: <code>POST/GET /sparring/sessions</code>, estados <code>created→active→finished</code></td><td>🔄 WIP</td><td><code>POST/GET /api/v1/sparring/sessions</code> y <code>POST .../start</code>. Solo el dueño lee la sesión. <code>feature/07_204_spar_04_sessions</code></td></tr>
<tr><td>SPAR-05</td><td>SPAR-04</td><td>API moves: <code>expected_ply</code> + <code>request_id</code>, unicidad <code>(session_id, ply)</code></td><td>🔄 WIP</td><td><code>POST /api/v1/sparring/sessions/{id}/moves</code>. El mismo <code>request_id</code> reusa la jugada; un ply tardío responde 409. El turno del bot queda en SPAR-06. <code>feature/07_205_spar_05_session_moves</code></td></tr>
<tr><td>SPAR-06</td><td>SPAR-03</td><td>Worker turno bot: latencia, timeout, pausa si falla Maia (sin sustituto SF)</td><td>🔄 WIP</td><td>Tras el start o la jugada humana, el bot responde y guarda la latencia. Si Maia falla o supera el timeout, la sesión pasa a paused. <code>feature/07_206_spar_06_bot_turn</code></td></tr>
<tr><td>SPAR-07</td><td>SPAR-05</td><td><code>finish</code> / abandono / reloj: reglas chess.js + terminación registrada</td><td>✅ Done</td><td><code>POST .../finish</code> cierra por resignación o abandono. Mate, tablas y reloj de servidor quedan registrados. Verificado en vivo. <code>feature/07_207_spar_07_finish</code></td></tr>
<tr><td>SPAR-08</td><td>SPAR-07</td><td>UI: configuración (color, nivel, modo), tablero juego sin eval en vivo</td><td>✅ Done</td><td><code>/coach/sparring</code> configura color, red Maia 1600 o 1800, modo y ritmo. El rango previsto es 1100–1900 de 100 en 100. Reutiliza <code>CoachStudyWorkspace</code> sin evaluación en vivo. Verificado en vivo. <code>feature/11_200_sparring_board_ui</code></td></tr>
<tr><td>SPAR-09</td><td>SPAR-07</td><td>Job post-sesión Stockfish: <code>POST .../analysis</code> idempotente, procedencia sparring</td><td>✅ Done</td><td><code>POST/GET .../analysis</code> reusa el job y marca la partida como <code>sparring</code>. Perfil liviano depth 8 / multipv 1. Verificado en vivo. <code>feature/07_208_spar_09_post_analysis</code></td></tr>
<tr><td>SPAR-10</td><td>SPAR-09</td><td>UI revisión: enlace a análisis Coach / decisiones post-partida</td><td>✅ Done</td><td>Al terminar, pide el análisis y abre el layout Coach cuando el job termina. Ritmo 10+5 en la configuración. Verificado en vivo. <code>feature/11_202_spar_10_review</code></td></tr>
<tr><td>SPAR-11</td><td>SPAR-04</td><td>Eventos outbox: <code>sparring.session_*</code>, <code>analysis.completed</code></td><td>✅ Done</td><td><code>outbox_events</code> publica inicio, jugada, cierre y análisis completado. El dedup evita repetir el mismo ply o cierre. Verificado en vivo. <code>feature/07_209_spar_11_outbox</code></td></tr>
<tr><td>SPAR-12</td><td>SPAR-06</td><td>Proveedor simulado + smoke test Maia real; medir latencia/memoria</td><td>✅ Done</td><td>Smoke simulado y Maia-1 1600/1800. p95 local 140 ms y 147 ms; pico RSS de <code>lc0</code> unos 104 MB. Verificado en vivo. <code>feature/07_210_spar_12_maia_smoke</code></td></tr>
<tr><td>SPAR-13</td><td>SPAR-08</td><td>Continuar desde FEN/PGN/ejercicio (metadata origen, sesión nueva)</td><td>✅ Done</td><td>La sesión nueva guarda origen FEN, PGN o ejercicio. Una FEN sola deja la historia incompleta. Verificado en vivo. <code>feature/07_211_spar_13_continue</code></td></tr>
<tr><td>SPAR-14</td><td>SPAR-09</td><td>Modos conversión / resistencia / plan versionado</td><td>✅ Done</td><td>Conversión y resistencia analizan alumno y rival por separado. El modo plan guarda la versión y no corrige el plan. Verificado. <code>feature/07_212_spar_14_modes</code></td></tr>
<tr><td>SPAR-15</td><td>DEEP-11</td><td>(Opcional) Contraste Lc0 en críticas del análisis post-sparring</td><td>⬜ Todo</td><td>Dep. plan <a href="./issues-plan-implementacion-analisis-profundo.md">DEEP-08…12</a></td></tr>
<tr><td>SPAR-27</td><td>SPAR-07</td><td>Suspender una partida sin ritmo y retomarla después</td><td>✅ Done</td><td><code>POST .../adjourn</code> pausa la sesión. Suspender solo aparece sin reloj. Retomar la reactiva. Con ritmo responde 422. <code>feature/07_213_spar_27_adjourn</code></td></tr>
</tbody>
</table>

## Ampliaciones posteriores al núcleo MVP

Tutor y antiimpulsividad son opcionales e independientes. Estas entregas son planificación, no funcionalidad implementada; la comparación básica BASE no requiere el panel longitudinal PRO.

| ID | Dependencias | Entrega | Estado |
|---|---|---|---|
| SPAR-16 | SPAR-05, SPAR-07, SPAR-08 | Pipeline de propuestas versionadas: primera intención, sustitución/cancelación, timer servidor, ejecución única; sin depender del tutor | Todo |
| SPAR-17 | SPAR-16 | Antiimpulsividad por ritmo (§4.8): recordatorio o mínimo N desde inicio de turno, ejecución diferida, apuro, reloj y excepciones; tutor independiente | Todo |
| SPAR-18 | SPAR-16, SPAR-09 | Tutor opcional (§4.7): Stockfish/Lc0/auto_context, ayudas, fallback explícito y evidencia separada; sin modificar Maia | Todo |
| SPAR-19 | SPAR-13, SPAR-17, SPAR-09, SPAR-10 | MVP utilidad individual (§4.8.4): bloque versionado desde apertura fija, análisis de intentos, tasas/precisión/cobertura por condición y coste temporal; sin A/B formal ni PRO | Todo |
| SPAR-20 | SPAR-19; rúbrica experta | Futuro: conceptos de apertura (§4.9), indicadores contextuales, excepciones, revisión y transferencia a otras posiciones/partidas | Backlog futuro |
| SPAR-21 | SPAR-13, SPAR-07, SPAR-09, SPAR-10 | Reentrenar errores propios con Maia y relojes originales (§4.10): selección SF, retroceso contextual, snapshot asimétrico, procedencia por campo e intentos comparables | Todo |

SPAR-17 funciona sin SPAR-18. SPAR-18 puede funcionar sin SPAR-17. Sus pruebas deben cubrir las cuatro combinaciones, sin dependencia implícita entre controles.

SPAR-19 compara dentro de cada jugador y de configuraciones equivalentes; registra aprendizaje por repetición y no promete causalidad/generalización. El PGN conserva la partida efectiva; eventos preservan intentos y tiempos. Las jugadas de apertura precargadas no entran en métricas.

SPAR-20 evalúa desarrollo, centro, seguridad del rey, movimientos repetidos y exposición de dama **según contexto**, sin exigir repertorio memorizado ni inferir comprensión desde cp. Primero rúbrica/ejemplos/contraejemplos; después indicadores y revisión humana. Fuera del MVP y sin fecha comprometida.

SPAR-21 amplía SPAR-13 después del núcleo MVP. Reutiliza contexto PGN/FEN, reloj servidor, análisis posterior y bloque versionado; no exige implementar SPAR-17/18/19, el generador de ejercicios ni PRO. Preset rapid estándar perdidas, sin Chess960; sin fuente activa. Relojes originales se reconstruyen antes de la decisión desde el prefijo, sin duplicar incremento; faltantes/manuales/estimados se distinguen. Aceptación y fixtures: spec §4.10.5. La evaluación posterior no revela la solución durante un intento autónomo.

### Resumen backlog

<table>
<thead>
<tr><th>Estado</th><th>IDs</th></tr>
</thead>
<tbody>
<tr><td>✅ Done</td><td>SPAR-01, SPAR-02, SPAR-07, SPAR-08, SPAR-09, SPAR-10, SPAR-11, SPAR-12, SPAR-13, SPAR-14, SPAR-27</td></tr>
<tr><td>🔄 WIP</td><td>SPAR-03, SPAR-04, SPAR-05, SPAR-06</td></tr>
<tr><td>⬜ Todo</td><td>SPAR-15…19, SPAR-21</td></tr>
</tbody>
</table>

**Orden sugerido (MVP):** SPAR-01 y SPAR-02 ya en `main`. Seguir con SPAR-03 → status FEAT-069 → SPAR-04 → SPAR-05 → SPAR-06 → SPAR-07 → SPAR-08 → SPAR-09 → SPAR-10 → SPAR-11 → SPAR-12 → SPAR-13.

**Después del MVP:** SPAR-16 → SPAR-17 → SPAR-19 (con SPAR-13 y análisis posterior). SPAR-18 es independiente de la pausa. SPAR-20 queda en backlog futuro tras validar casos concretos. SPAR-14 (modos avanzados), integración STRAT/INST (spec §5–6) y SPAR-15 (si DEEP **C** está en prod) conservan sus dependencias propias.

SPAR-21 puede seguir a SPAR-13/09/10 sin esperar tutor, antiimpulsividad o conceptos de apertura; su entrega incluye reconstrucción temporal, UI, trazabilidad y pruebas del §4.10.5.

**Dependencia crítica:** SPAR-09 requiere pipeline Stockfish servidor estable (mínimo job partida o análisis críticas persistido).
