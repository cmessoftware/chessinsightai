# Roadmap pendiente (checklist)

[← Changelog](/changelog) · [Resumen para compartir](/changelog/pendientes/resumen) · [Índice del roadmap](./00-roadmap-index.md)

_Acceso: solo administradores (ruta `/changelog/pendientes`, sesión admin)._

**Actualizado:** 2026-12-10 (UTC) · **Ítems:** 97

Lista generada desde los trackers con estado **⬜ Todo**. Regenerar:

```bash
node scripts/sync-roadmap-pending-checklist.mjs
# o: npm run roadmap:sync-pending
```

_Marcar ítems aquí es solo seguimiento visual; el estado canónico sigue en cada tracker HTML._

## Coach UI (clasificación y catálogo)

Tracker: [`issues-coach-move-classification-pedagogy-mini-plan.md`](./designs/issues-coach-move-classification-pedagogy-mini-plan.md)

### Prioridad P1

- [ ] **BUG-103** — La descripción editada desde la tabla Partidas se revierte a «Blancas vs Negras» al abrir la partida. _(deps: FEAT-048 / FEAT-055)_ — _Reportado por Sergio el 2026-11-08; pendiente de reproducción técnica. Pasos: 1) editar la descripción inline en Partidas, por ejemplo «Anderssen vs NN»; 2) guardar y comprobar que la tabla muestra Anderssen como blancas y NN como negras; 3) ingresar a la partida y esperar unos segundos. Obtenido: inicialmente se muestra el valor modificado, pero luego reaparece «Blancas vs Negras». Control: al modificar los nombres desde el formulario de edición de encabezados PGN, el cambio se aplica correctamente. Esperado: conservar los nombres editados en tabla y detalle, también tras terminar la carga, refrescar y reabrir. Causa no confirmada. Copiado desde el PR #236, que no se mergea._
- [ ] **DB-BUG-05** — Reintentar o volver a analizar una partida puede duplicar jugadas críticas y dejar resultados parciales. _(deps: FEAT-112 / FEAT-115 / BUG-117)_ — _Cada solicitud crea un trabajo. El worker confirma las filas individualmente y el listado lee todas las filas de la partida. Aceptación: un doble envío o reintento de la misma solicitud no genera trabajo duplicado. Un reanálisis intencional publica de forma atómica un conjunto de hasta cinco jugadas, con puntaje y motivos. Si falla, conserva el último conjunto completo. Probar doble envío, reanálisis y fallo a mitad. [Código revisado](https://github.com/cmessoftware/chessinsightai/blob/488a72f6ea246d3110c1c8672b33488860763a82/src/modules/module07/repository.py#L169-L248)._
- [ ] **EST-BUG-02** — Fuente de evaluación se registra como lichess para cualquier PGN con evals completas. _(deps: EST-FEAT-03)_ — _Código. `coach_game_statistics_compute.py`: SOURCE_EXPORT = lichess. Distinguir proveedor de importación, evaluación embebida y motor/version/profundidad cuando estén informados. Origen desconocido permanece desconocido; no inventar procedencia._
- [ ] **EST-FEAT-07** — Estado y errores accionables al calcular estadísticas. _(deps: EST-BUG-01)_ — _Mostrar cálculo en curso, fallo y reintento; separar error de cálculo de ausencia de estadísticas. Si el tiempo de procesamiento requiere job, diseñarlo antes de asumir un timeout mayor. No presentar ceros como cálculo exitoso._
- [ ] **FEAT-101** — Distinguir categoría visual de fuente/corpus y registrar cambios manuales. _(deps: BUG-099 / FEAT-100)_ — _Mostrar origen: regla automática, override local o corpus persistido. Resumen de valores previos/nuevos, IDs modificados/rechazados y conteo; restauración del lote mediante valores anteriores. Cambiar corpus hoy borra overrides de los IDs actualizados: hacer ese efecto visible y acordar si debe mantenerse. Verificado 2026-11-08 en `main`: hay selector «Automática» y chip Manual, y el corpus es otro control, pero el aviso de fuente no dice que se borran los overrides, no lista previos/nuevos ni rechazados, y no restaura el lote._
- [ ] **FEAT-119** — Móvil: mover piezas en el tablero eligiendo casilla inicial y casilla final (tap/clic). Hoy solo entra bien por drag&drop. _(deps: FEAT-083 / FEAT-08)_ — _Observado en móvil (p. ej. «Nueva partida»): arrastre poco usable. Spec: [feat-119-board-tap-to-move.md](./feat-119-board-tap-to-move.md). Aceptación: resaltar origen, destino legal = misma jugada que D&D (coronación incluida), ilegal no mueve, cancelar/cambiar origen, convivir con drag. Probar análisis, variantes y Cargar Posición. Rama sugerida `feature/11_119_tap_to_move`. Doc previa en PR [#263](https://github.com/cmessoftware/chessinsightai/pull/263)._
- [ ] **LOG-BUG-11** — Crear o editar un usuario puede guardar cambios aunque falle la asignación del grupo. _(deps: LOG-FEAT-04 / LOG-FEAT-05 / LOG-FEAT-06)_ — _La API confirma los cambios del usuario antes de asignar el grupo. Con un grupo inexistente, el alta puede dejar creada la cuenta y la edición puede cambiar correo, contraseña, rol o estado aunque la API devuelva 404. Aceptación: guardar usuario y grupo en una sola transacción. Probar alta y edición con grupo inválido y verificar que el estado previo se conserva. [Código revisado](https://github.com/cmessoftware/chessinsightai/blob/488a72f6ea246d3110c1c8672b33488860763a82/src/api/routers/auth.py#L299-L402)._
- [ ] **MENT-FEAT-03** — Candidatas legibles y contrastables. _(deps: MENT-BUG-04 / M-5)_ — _Mostrar SAN, idea, motivo de inclusión, respuesta rival exigente y descarte concreto; UCI solo técnico. D1–D5 agrupa tipos, no sustituye ranking objetivo. Mantener ranking motor separado del orden didáctico y permitir defensa, profilaxis o mejora tranquila; máximo 2–3 opciones iniciales, ampliables._
- [ ] **MENT-FEAT-04** — Criticidad explicada con evidencia de la posición. _(deps: MENT-BUG-01 / M-3)_ — _Explicar casillas/piezas, amenaza o transformación y qué verificar. Distinguir forzada, táctica, estratégica y tranquila; una única respuesta legal no exige comparar tres candidatas. Crit no es gravedad del error. Reemplazar crit 9.7 aislado por significado y escala documentada; calibración aún pendiente._
- [ ] **MENT-FEAT-05** — Corpus equilibrado para evaluar el modelo. _(deps: MENT-FEAT-01 / M-11)_ — _Admitir solo rapid, clásicas y correspondencia; excluir blitz y bullet del análisis mental, ejemplos y validación. Separar propias/elite, ritmos admitidos, blancas/negras, críticas/tranquilas y tácticas/estratégicas. Ritmo desconocido requiere verificación antes de métricas por ritmo. Congelar muestra antes de ver salidas. Medir omisiones y falsas alarmas por estrato; no medir solo coincidencia con la primera línea del motor. Ampliar muestra con posiciones estratégicas elegidas por el entrenador._
- [ ] **MENT-FEAT-06** — Pausa orientativa y modo tranquilo con chequeo de seguridad. _(deps: M-4)_ — _No presentar 10 s como regla universal. Bloquear assessment en blitz/bullet con mensaje de alcance; permitir rapid, clásicas y correspondencia. Considerar ritmo numérico PGN, incremento, reloj si existe y complejidad; si falta reloj declarar dato ausente. No penalizar ajedrez diario con una pausa artificial. Revisar parseo 600+5, 900+10, clásicas y 1/259200; 300 s se usa únicamente como control negativo de admisión y debe rechazarse para análisis mental; Elo por sí solo no valida el tiempo._
- [ ] **MENT-FEAT-07** — Registro reproducible de cada revisión. _(deps: MENT-FEAT-01)_ — _Guardar versión app/reglas, PGN/FEN, ply y rama, POV, fuente, scores/depth, juicio ciego del instructor y respuesta alumno. Separar no disponible de seguro/sin alerta. Misma posición por PGN y FEN sin contexto debe declarar la información que falta._
- [ ] **MENT-FEAT-08** — Advertencias proporcionales y ayudas escalonadas. _(deps: M-6 / M-8)_ — _S1–S4 sin alertas no certifica seguridad. Sacrificio intencional requiere respuesta y compensación verificadas; no rechazarlo solo por material atacado. Ayudas: pista del cambio → recurso rival → candidatas → línea corta, conservando intento inicial._
- [ ] **MENT-FEAT-09** — **Fixtures P1–P3 / E1–E2.** _(deps: MENT-FEAT-05/07)_ — _Cargar PGN y fragmentos SetUp/FEN; organizar tres partidas propias rapid y dos de estudio/elite. Mantener IDs estables, corpus explícito, POV, ritmo original y verificado, fuente, integridad/completitud y posiciones C01–C16. Verificar exactamente cinco fixtures y reportar omisiones/duplicados sin sobrescribir. Rechazar blitz/bullet para assessment y métricas; ritmo desconocido queda pendiente salvo estudio sin reloj, fuera de métricas por ritmo. E1 histórico no equivale a elite moderna; fragmentos no cuentan como partidas completas. Conservar PGN propios y metadatos en ámbito privado, sin volcarlos al repo público._
- [ ] **MENT-FEAT-10** — **Recorrido ciego por posiciones.** _(deps: MENT-FEAT-01/02/07)_ — _Congelar selección antes de revelar salidas; incluir críticas y controles tranquilos. Ocultar continuación histórica, resultado, comentarios reveladores, Mental y motores. Guardar primer intento del alumno y juicio independiente del instructor antes de revelar Mental y después evidencia motor. Marcar casos reconocidos y excluirlos de medición ciega. Reabrir conserva intento original; ayudas y nuevos intentos quedan separados._
- [ ] **MENT-FEAT-11** — **Registro por decisión.** _(deps: MENT-FEAT-03/07)_ — _Guardar si se detuvo (sí/no/no consta), fuente de ese dato (autorreporte/observación/registro de reloj), tiempo de sesión separado del reloj histórico, amenaza detectada, 2–3 candidatas SAN con idea, respuesta rival prevista y continuación calculada por candidata, elección y motivo. Permitir una sola candidata si la posición lo justifica. Separar respuesta rival prevista de la realmente jugada y elección del ejercicio de jugada histórica. No inferir pensamientos a partir del tiempo ni completar campos ausentes con suposiciones._
- [ ] **MENT-FEAT-12** — **Contraste Stockfish / Lc0 / Maia.** _(deps: MENT-BUG-05 / MENT-FEAT-03/07)_ — _Relacionar elección y jugada histórica con candidatas humanas, del modelo y de cada motor; conservar coincidencias, alternativas válidas, omisiones y respuestas refutadoras. Guardar FEN/POV/rama, motor y versión/red o modelo/Elo, parámetros, PV, score/tipo/POV, profundidad o presupuesto disponible y procedencia/fecha. Stockfish y Lc0 aportan evaluación/líneas; Maia aporta plausibilidad humana según su modelo, no verdad objetiva. No mezclar probabilidades Maia con centipeones ni promediar scores incompatibles. Evidencia ausente o incompleta se indica como tal, sin fabricar evaluación ni exigir los tres motores para registrar la sesión._
- [ ] **MENT-FEAT-13** — **Vistas de revisión.** _(deps: MENT-FEAT-09…12)_ — _Fixtures con admisión y completitud; resumen por partida; detalle por posición con intentos, fases y evidencia; comparación propias vs estudio/elite por tema, color y ritmo; comentarios del instructor con autor, fecha, caso/FEN, decisión y estado; backlog priorizado filtrable MENT-BUG/MENT-FEAT. Navegar de un hallazgo a su posición y versión sin contaminar la fase ciega. Los comentarios posteriores no alteran el juicio ciego original._
- [ ] **MENT-FEAT-14** — **Control trazable del gate.** _(deps: M-11 / MENT-FEAT-01/07/13)_ — _Mostrar cada requisito M-11 como pendiente/cumplido/bloqueado/no aplica con evidencia enlazada y motivo; conteos verificables por partida/posición, versión, revisores y firma/fecha. Separar cobertura de fixtures, cierre técnico y aceptación pedagógica. Cinco fixtures o una reunión no cierran automáticamente M-11. Mantener sus requisitos vigentes y bloqueos P0._
- [ ] **MENT-FEAT-15** — **Modelo de datos y persistencia.** _(deps: MENT-FEAT-07/13)_ — _Definir sesión HITL, revisión y comentario vinculado a partida/fixture, FEN antes de mover, turno/POV, ply/rama y corrida. Guardar autor, rol, fechas, versión app/reglas y una instantánea inmutable de la propuesta revisada: modo fast/critical, pausa, trigger E*, candidata D*, chequeo S* o explicación/plan. Admitir comentario general del assessment. La referencia debe permitir reconstruir qué se comentó aunque el modelo cambie. Persistir en servidor con migración y contrato API documentados; no depender solo de memoria o localStorage._
- [ ] **MENT-FEAT-16** — **Captura contextual en Mental 1600.** _(deps: MENT-FEAT-15 / MENT-FEAT-10)_ — _Acción “Comentar” junto a cada propuesta y al assessment completo; panel con texto del sistema, comentario libre, acuerdo/desacuerdo/parcial/no evaluable, motivo y propuesta de corrección o ejemplo. Motivos: omisión, falsa alarma, error técnico, candidata/respuesta rival inadecuada, explicación o vocabulario confuso, pausa impropia o falta de contexto. Elegir una candidata conserva SAN/UCI y su idea. Guardar sin perder posición ni campos al navegar; mostrar guardando/guardado/error y reintento sin duplicados. Disponible después de revelar el modelo; nunca revelar propuestas o feedback previo durante el intento ciego._
- [ ] **MENT-FEAT-17** — **API, permisos e historial.** _(deps: MENT-FEAT-15/16)_ — _Crear, consultar, responder y editar comentarios con historial de revisiones, sin sobrescribir el juicio ciego ni la instantánea evaluada. Controlar acceso por propietario o participación autorizada en la sesión; rol instructor no concede acceso global a partidas privadas. Conservar autores distintos y desacuerdos entre revisores. Definir política de eliminación y validar aislamiento entre usuarios, referencia a corrida/posición y reintentos idempotentes. Reabrir sesión tras recargar recupera comentarios y estados._
- [ ] **MENT-FEAT-18** — **Bandeja y resolución del feedback.** _(deps: MENT-FEAT-13/14/17)_ — _Listar por sesión, partida y posición; filtrar por autor, componente del modelo, motivo, prioridad y estado: abierto/en revisión/acordado/descartado/resuelto. Cada transición guarda responsable, fecha y motivo; “resuelto” requiere evidencia o nueva corrida. Vincular o proponer MENT-BUG/MENT-FEAT reutilizando issues existentes, con esperado/obtenido y criterio de aceptación; no crear tickets externos automáticamente. Navegar de comentario a propuesta original y comparar con la versión corregida. Exportar resumen de sesión con comentarios, decisiones y referencias; excluir material privado de cualquier salida pública._
- [ ] **MENT-FEAT-19** — **Validación funcional HITL.** _(deps: MENT-FEAT-15…18 / M-11)_ — _Verificar recorrido completo: abrir sesión → revelar assessment → comentar trigger, candidata y explicación → recargar → recuperar → resolver o vincular issue → repetir con reglas nuevas conservando originales. Cubrir negras, variantes, FEN repetida en distintas partidas, cambio rápido de posición, motor ausente, error de guardado y usuario sin acceso. Confirmar ausencia de filtración al recorrido ciego y que comentarios/resoluciones no marcan automáticamente M-11 como aprobado. Documentar evidencia de aceptación antes de marcar Done._

### Prioridad P2

- [ ] **LOG-BUG-12** — El filtro por fecha del registro de actividad no coincide con la fecha que muestra la tabla. _(deps: LOG-FEAT-09)_ — _La API interpreta los límites en UTC y la UI muestra hora local. En Argentina, un evento del 12/11 a las 22:30 se muestra como 12/11, pero queda fuera del filtro de ese día. Aceptación: aplicar los límites en la misma zona horaria que usa la tabla y probar ambos límites del día. [Código revisado](https://github.com/cmessoftware/chessinsightai/blob/488a72f6ea246d3110c1c8672b33488860763a82/src/api/services/activity_log_service.py#L75-L83)._
- [ ] **MENT-FEAT-20** — **Entrada «Revisión guiada».** _(deps: FEAT-07 / MENT-FEAT-02)_ — _Desde una decisión analizada y persistida, abrir el ejercicio. Tablero con el FEN previo, el turno y la orientación elegida; el panel de motor y la respuesta quedan ocultos en el intento inicial. Si las líneas ya se vieron, marcar la sesión como revisión abierta. Sin decisión, no ofrecer el ejercicio ni llamar al modelo. Una decisión ajena responde 404._
- [ ] **MENT-FEAT-21** — **Intento del alumno.** _(deps: MENT-FEAT-11 / MENT-FEAT-20)_ — _De una a tres candidatas UCI distintas, una elegida, réplica y continuación opcionales en orden, y una nota de hasta 400 caracteres. Validar la secuencia con python-chess desde el FEN previo. Una candidata legal fuera del MultiPV queda como no evaluada. La orientación visual del tablero no cambia el turno ni el bando._
- [ ] **MENT-FEAT-22** — **API de la sesión.** _(deps: MENT-FEAT-20/21)_ — _`POST /api/v1/module07/decisions/{decision_id}/guided-review`. Reutilizar autenticación y `get_decision`. `session_id` ligado a usuario, decisión y huella de evidencia; `request_id` idempotente (mismo contenido reutiliza el resultado, otro contenido devuelve 409); `turn` 1 o 2. Códigos: 404 ajena o inexistente, 422 intento inválido, 409 evidencia o turno cambiados, 429 cuota. Invalidar sesión y respuesta en vuelo si hay reanálisis o cambia el FEN. Una sola llamada facturable por intento dentro de la ventana de deduplicación. En el piloto, memoria local implica una sola instancia de API._
- [ ] **MENT-FEAT-23** — **Consigna según la evidencia.** _(deps: MENT-FEAT-04 / MENT-FEAT-22)_ — _Acciones cerradas: `ask_reply` (buscar la réplica verificada sin revelarla), `compare_candidates` (dos líneas con evidencia comparable), `summarize` (intento completo o segundo turno) y `abstain` (pack insuficiente, candidata sin cobertura o bloqueo de diagnóstico). El servidor compone el texto y muestra SAN, PV y scores solo desde referencias autorizadas para esa fase. No comparar scores de tipo o perspectiva distintos; el mate es categoría propia. Una caída de evaluación posterior no autoriza por sí sola la consigna de pausa previa. Ante discrepancia de FEN, ply, turno o bando, abstenerse._
- [ ] **MENT-FEAT-24** — **Proveedor, cuota y fallback.** _(deps: MENT-FEAT-23)_ — _Flag apagado por defecto. Proveedor sustituible; piloto con OpenAI Responses, Structured Outputs y razonamiento desactivado. Credencial solo en backend, timeout 5 s, como máximo una llamada por solicitud válida y sin reintentos automáticos. Cuota por usuario y límite diario global. No enviar nombres, PGN completo, identificadores de usuario ni comentarios importados. El modelo no tiene herramientas ni permisos de escritura. Timeout, esquema inválido o referencia ajena devuelven fallback determinista y dejan el análisis estándar disponible. Los logs omiten el PGN y el texto del alumno._
- [ ] **MENT-FEAT-25** — **Panel en el análisis.** _(deps: MENT-FEAT-22/23)_ — _Hasta dos turnos por posición. Descartar una respuesta tardía si cambió la decisión o el FEN. Volver al análisis estándar en cualquier momento. Probar negras y tablero invertido._
- [ ] **MENT-FEAT-26** — **Piloto y puerta de ampliación.** _(deps: MENT-FEAT-23/24/25)_ — _30–50 casos con etiqueta docente de la intervención esperada: defensa omitida, candidatas cercanas, mate, negras, pack insuficiente y pérdida retrospectiva. Comparar a ciegas el agente con una plantilla que usa las mismas consignas y elige la acción por reglas. Medir si el alumno completa la réplica o la comparación en el intento siguiente; separar revisión a ciegas de revisión con líneas ya vistas. Ampliar el acceso solo con cero jugadas inventadas o errores de FEN/bando, preferencia docente en al menos dos tercios de los casos evaluables, y con latencia p95 y costo medidos frente a la plantilla._

### Resto

- [ ] **DB-FEAT-02** — cambiar tabla module07_decision_points por coach_decision_points — _Actualizar referencias en código Python_
- [ ] **DB-FEAT-03** — cambiar tabla module07_analysis_jobs por coach_analysis_jobs — _Actualizar referencias en código Python_
- [ ] **DB-FEAT-04** — cambiar tabla module07_ply_annotations por coach_ply_annotations — _Actualizar referencias en código Python_
- [ ] **FEAT-105** — En filtro avanzado agregar «Analisis manual».
- [ ] **LOG-FEAT-01** — Soporte para login con usuario de Google
- [ ] **LOG-FEAT-02** — Soporte para login con usuario de Chess.com
- [ ] **LOG-FEAT-03** — Soporte para login con usuario de Lichess
- [ ] **LOG-FEAT-07** — Rol de Instructor — _1. Rol de user 2. Agregar permisos para gestionar grupos de alumnos._
- [ ] **LOG-FEAT-08** — Rol de Instructor — _1. Agregar permisos para gestionar partidas de alumnos / grupos de alumnos. 1. Clonar estudios completos o partidas seleccionadas por filtro avanzado. 2. Insertar nuevas partidas/estudios desde menu "insertar partidas" a un alumno o grupo de alumnos. 2. Agregar permisos para ver reportes de alumnos._
- [ ] **RPT-FEAT-06** — Aperturas y defensas utilizadas. 1. Ordenadas de la más usada a la menos usada, por línea principal (PV) y por variantes. 2. Resultado de cada caso. _(deps: RPT-FEAT-01)_
- [ ] **RPT-FEAT-07** — Listado de partidas con rachas. 1. Ganadas, según la combinación: > 0 blunders propios y sin blunder del rival; > 0 blunders propios y > 0 blunders del rival; igual para errores; igual para solo inexactitudes; ganadas por tiempo. 2. Perdidas, con las mismas combinaciones, y perdidas por tiempo. 3. Tablas: con desventaja en el medio juego; con ventaja en el medio juego; tipo (ahogado, repetición, acuerdo, material insuficiente). _(deps: RPT-FEAT-01)_ — _Blunder, error e inexactitud salen de `chess_statistics`_
- [ ] **RPT-FEAT-08** — Análisis de survivorship bias: diseñar qué presentar y cómo _(deps: RPT-FEAT-01)_ — _El entregable de este ítem es el diseño, antes de implementarlo_

## Análisis profundo (servidor)

Tracker: [`issues-plan-implementacion-analisis-profundo.md`](./deep_analysis/issues-plan-implementacion-analisis-profundo.md)

- [ ] **DEEP-01** ⬜ Todo — Infra jobs compartida: leases, `attempt_id`, heartbeat, cancelación UCI, outbox transaccional
- [ ] **DEEP-02** ⬜ Todo — Migraciones entidades B: `GameAnalysis`, plies, `CriticalPosition`, dedup huella
- [ ] **DEEP-03** ⬜ Todo — Worker B perfil `server_deep_v1`: línea principal Stockfish, paridad CA Python
- [ ] **DEEP-04** ⬜ Todo — API B: encolar análisis partida, GET análisis/críticas, cancel/retry
- [ ] **DEEP-05** ⬜ Todo — UI: «Analizar en servidor», progreso poll, origen liviano vs profundo
- [ ] **DEEP-06** ⬜ Todo — Filtro «Partidas para revisar» + indicadores desde análisis persistido B
- [ ] **DEEP-08** ⬜ Todo — Adaptador UCI Lc0 + env/pesos/licencia (OpenSpec deploy)
- [ ] **DEEP-09** ⬜ Todo — Worker C `lc0_critical_v1`: before/after, candidatas, reanálisis 1 ronda
- [ ] **DEEP-10** ⬜ Todo — Persistencia `EngineRun` / `EngineComparison` + comparador versionado
- [ ] **DEEP-11** ⬜ Todo — API C: `POST .../lc0-jobs`, list/get comparisons
- [ ] **DEEP-12** ⬜ Todo — UI críticas: «Contrastar con Lc0», dos columnas SF vs Lc0 (sin barra mezclada)
- [ ] **DEEP-13** ⬜ Todo — Tablas/migraciones A: `deep_analysis_jobs`, runs, results, notifications
- [ ] **DEEP-14** ⬜ Todo — API A + worker posición perfil `general`
- [ ] **DEEP-15** ⬜ Todo — Socket.IO rooms `user:{id}` + notificaciones persistentes
- [ ] **DEEP-16** ⬜ Todo — Perfil `sacrifice_attack` + calibración defensas / Lc0 opcional en presupuesto
- [ ] **DEEP-17** ⬜ Todo — Redis read-through FEN (opcional robustez)
- [ ] **DEEP-18** ⬜ Todo — HITL 10–20 posiciones divergencia SF/Lc0 documentadas
- [ ] **DEEP-19** ⬜ Todo — Métricas operativas jobs (cola, fallos, GPU Lc0)

## Mental 1600

_Sin ítems ⬜ Todo en `coach-mental-1600-mini-plan.md`. Los **MENT-BUG/MENT-FEAT** pendientes figuran en **Coach UI** arriba._

## Sparring Maia (plan)

Tracker: [`issues-plan-implementacion-sparring-maia.md`](./deep_analysis/issues-plan-implementacion-sparring-maia.md)

- [ ] **SPAR-01** ⬜ Todo — OpenSpec: binario Maia, pesos, licencias, variables `MAIA_*` / GPU opcional
- [ ] **SPAR-02** ⬜ Todo — Migraciones `SparringSession`, `SparringMove`, `ModelPrediction` (campos spec §4.3)
- [ ] **SPAR-03** ⬜ Todo — Adaptador Maia servidor: UCI, presets nivel (−100/0/+100), cache key con historial
- [ ] **SPAR-04** ⬜ Todo — API: `POST/GET /sparring/sessions`, estados `created→active→finished`
- [ ] **SPAR-05** ⬜ Todo — API moves: `expected_ply` + `request_id`, unicidad `(session_id, ply)`
- [ ] **SPAR-06** ⬜ Todo — Worker turno bot: latencia, timeout, pausa si falla Maia (sin sustituto SF)
- [ ] **SPAR-07** ⬜ Todo — `finish` / abandono / reloj: reglas chess.js + terminación registrada
- [ ] **SPAR-08** ⬜ Todo — UI: configuración (color, nivel, modo), tablero juego sin eval en vivo
- [ ] **SPAR-09** ⬜ Todo — Job post-sesión Stockfish: `POST .../analysis` idempotente, procedencia sparring
- [ ] **SPAR-10** ⬜ Todo — UI revisión: enlace a análisis Coach / decisiones post-partida
- [ ] **SPAR-11** ⬜ Todo — Eventos outbox: `sparring.session_*`, `analysis.completed`
- [ ] **SPAR-12** ⬜ Todo — Proveedor simulado + smoke test Maia real; medir latencia/memoria
- [ ] **SPAR-13** ⬜ Todo — Continuar desde FEN/PGN/ejercicio (metadata origen, sesión nueva)
- [ ] **SPAR-14** ⬜ Todo — Modos conversión / resistencia / plan versionado
- [ ] **SPAR-15** ⬜ Todo — (Opcional) Contraste Lc0 en críticas del análisis post-sparring

## Sparring Maia (servidor)

Tracker: [`issues-sparring-maia-server-mini-plan.md`](./deep_analysis/issues-sparring-maia-server-mini-plan.md)

- [ ] **SPAR-16** ⬜ Todo — Config «tiempo de reflexión» del bot en UI nueva partida sparring: `instant` · `fixed_ms` · `random_ms` [min,max] · presets (p. ej. Rápido / Normal / Lento, equivalente Lucas Chess). Persistir en `model_config_snapshot` / JSON de sesión.
- [ ] **SPAR-17** ⬜ Todo — Orquestación servidor: calcular jugada Maia en cuanto toca al bot; responder API con UCI + `model_latency_ms`; aplicar `display_delay_ms = f(config, latency)` (p. ej. `max(config_min, latency + jitter)` con tope). Cliente recibe jugada solo tras ventana de presentación acordada o recibe ambos timestamps para animar localmente.
- [ ] **SPAR-18** ⬜ Todo — UI tablero: indicador «Maia está pensando…» durante delay; animación de pieza al expirar; opción desactivar humanización (torneo / análisis rápido). Tests: delay 0 vs 2–5 s no bloquea commit idempotente del ply.
- [ ] **SPAR-19** ⬜ Todo — Reloj sparring: si hay `time_control`, descontar tiempo de reflexión del reloj del bot (no del humano); modo «práctica sin reloj» ignora descuento. Registrar en `SparringMove.elapsed_ms` tiempo visible + latencia modelo por separado si hace falta auditoría.
- [ ] **SPAR-20** ⬜ Todo — Perfil avanzado (P2): delay proporcional al ritmo de sesión (blitz vs rapid) o a complejidad heurística (captura vs quiet move); documentar límites; default off en MVP.
- [ ] **SPAR-21** ⬜ Todo — Reentrenar una decisión propia contra Maia conservando los relojes del punto de inicio. Una 15+10 puede retomarse en 03:21 y 06:48 con su +10, no con 15 minutos nuevos.
- [ ] **SPAR-A1** ⬜ Todo — Dependencia: pipeline Stockfish servidor estable (job partida o críticas persistido)
- [ ] **SPAR-A2** ⬜ Todo — Criterio aceptación #10: latencia p95 documentada con y sin humanización

