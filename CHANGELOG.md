# Changelog

**Roadmap pendiente (solo administrador):** [checklist en la app](/changelog/pendientes) (requiere sesión admin) · fuente en [`roadmap-pending-checklist.md`](docs/ai_chess_coach/roadmap/roadmap-pending-checklist.md) (`npm run roadmap:sync-pending`).

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Al escribir el nombre de un estudio, aparecen los estudios ya cargados en Importar PGN, el encabezado del PGN, Cargar Posición y Nueva partida (FEAT-145, #343).
- Nueva partida pide el nombre del estudio y del capítulo. Si el estudio queda vacío, se crea una partida suelta (FEAT-143, #341).
- Cargar Posición muestra un solo tablero, el de análisis, vacío al entrar y ubicado entre el FEN y los botones. Cargar posición deja esa posición en el mismo tablero para seguir el análisis; Guardar en Partidas la registra después (FEAT-146, #339).
- El instructor envía partidas seleccionadas o un estudio completo a alumnos o grupos asignados. Cada alumno recibe una copia en su biblioteca (EX-FEAT-01).
- El admin asigna el rol instructor. El instructor gestiona solo sus grupos de alumnos; el admin sigue viendo todos los grupos (LOG-FEAT-07).
- Sparring sigue en #335: sesiones, jugadas, turno de Maia, cierre, tablero, análisis posterior, revisión, outbox, smoke, continuar desde FEN/PGN/ejercicio (SPAR-04…13), modos conversión, resistencia y plan (SPAR-14) y suspender una partida sin ritmo para seguir usando el resto de ChessDash (SPAR-27).
- La nueva partida de sparring guarda el tiempo de Maia: Instantáneo, Rápido, Normal o Lento (SPAR-22).
- Tras calcular la jugada, la API espera el tiempo configurado y responde con la latencia del modelo y la espera de presentación (SPAR-23).
- SPAR-03 vuelve a partir del main actual: adaptador Maia UCI, proveedor simulado, presets de nivel y cache key con historial (#335).
- La lista de capítulos de un estudio muestra 5 capítulos por página. Con más de 5 aparecen los controles de página y el capítulo abierto queda en la suya (FEAT-141, #336).
- En el listado PGN, los símbolos de la jugada usan los mismos colores que el glifo del tablero (FEAT-140, #334).
- En un estudio se puede editar el nombre del capítulo, eliminarlo con confirmación, reordenarlo arrastrándolo y crear una partida nueva que queda en ese mismo estudio (FEAT-136, FEAT-137, FEAT-138, FEAT-139, #333).
- En Historial de reportes, «Solo míos» deja los reportes del usuario de la sesión. El listado del equipo sigue disponible (FEAT-128, #330).
- En un tablero jugable se puede mover tocando o haciendo clic en el origen y en un destino legal. La jugada es la misma que al arrastrar, coronación incluida (FEAT-119, #324).

### Documentation

- Recupera en main BUG-137, FEAT-143, FEAT-144 y FEAT-145, que habían quedado en las ramas apiladas después de mergear sin cambiar la base (#345).
- Queda persistida la especificación técnica del pipeline Generator → Critic → HITL. Es un borrador 0.1; la implementación espera el gap analysis de la sección 22 (#344).
- El tracker marca FEAT-145 como Done (#343).
- El tracker documenta FEAT-144: crear un estudio nuevo desde el listado de Estudios. Queda en Todo, sin implementar (#342).
- El tracker marca FEAT-143 como Done (#341).
- El tracker marca BUG-137 como Done (#340).
- El tracker marca FEAT-146 como Done (#339).
- El tracker marca LOG-FEAT-07 como Done. LOG-FEAT-08 sigue pendiente.
- El tracker de sparring marca SPAR-22 y SPAR-23 como Done. SPAR-24…26 siguen pendientes.
- El tracker de sparring marca SPAR-07…14 y SPAR-27 como Done. SPAR-03…06 siguen en WIP (#335).
- El tracker de sparring marca SPAR-01 y SPAR-02 como Done y SPAR-03 como WIP (#335).
- SPAR-02 vuelve a partir de SPAR-01: tablas de sesión, jugada y predicción. La migración queda detrás de `20261203_000001` (#327).
- SPAR-01 vuelve a partir del main actual: OpenSpec de Maia-3, variables `MAIA_*` y runbook de Windows (#326). Los PRs #200, #201, #202, #205 y #206 se cerraron sin merge.
- El tracker de UI marca FEAT-141 como Done (#336).
- El tracker de UI marca FEAT-140 como Done (#334).
- El tracker de UI registra BUG-136 y FEAT-136…139. FEAT-138 y FEAT-139 quedan en WIP (#333).
- El resumen del backlog queda en un solo bloque y coincide con las filas hasta FEAT-135. FEAT-119 y FEAT-135 salen del checklist pendiente (#332).
- La tabla de UI sigue hasta FEAT-135. Se quitaron las filas repetidas que la cerraban en FEAT-131 (#331).
- El tracker de UI queda ordenado del 1 al 135. FEAT-135 es la barra de evaluación junto al tablero. El 134 queda para el ritmo de Lichess (#329).
- El roadmap de la rama de Estudios recoge el cierre de las ramas anteriores: FEAT-088, FEAT-104 y FEAT-107…109 en Done, y FEAT-106 en Cancelado (#320).

### Fixed

- Si el FEN de Cargar Posición es inválido, un límite de error deja el aviso en pantalla y el análisis no deja la página en negro (BUG-137, #340).
- Si el FEN de Cargar Posición es inválido, el aviso queda en pantalla en castellano y el tablero sigue visible (#339).
- Guardar un capítulo de un estudio ya no copia ese PGN a los demás capítulos (BUG-136, #333).
- La importación de Lichess conserva el ritmo: la correspondencia no pasa a ultrabullet y una rápida no queda como correspondencia (BUG-134, #329).
- Al cambiar de capítulo o crear una partida nueva, el encabezado y el autoguardado no escriben las jugadas del capítulo anterior sobre la partida abierta (#328).
- Si la jugada crítica no tiene puntaje, el listado dice «Sin puntaje». Un cero guardado sigue como «Puntaje 0.0» (BUG-118, #323).
- El spinner del análisis profundo sigue el trabajo pedido: se cierra al terminar o fallar, también si no hay jugadas críticas o ya había resultados (BUG-117, #322).
- Variantes del panel PGN: cada par blanca/negra va en la misma fila que la línea principal. El paréntesis abre en la primera jugada y cierra en la última. Una subvariante queda entre las dos jugadas.
- BUG-131 (#306): una partida con análisis incompleto (pendiente, en curso o fallido) se puede borrar o volver a encolar. El job anterior se cancela si ya no tiene partidas.
- MENT-BUG-07: el panel mental muestra la FEN, el turno, la jugada objetivo y si el análisis es del cliente o del job. Si el tablero o el cursor no coinciden con esa decisión, queda un aviso. Girar el tablero no se trata como un desajuste.
- Login: si el servicio no responde, el aviso es de conexión y no «Credenciales inválidas». No se muestra el error interno.
- Panel PGN del estudio: en variantes, la numeración sigue el par de jugadas (`12. Nb3 Bb6`) en lugar de subir el número en cada ply (`13...` tras un `12.`).
- Git LFS ya no aplica a PGN de `docs/` ni a fixtures de curso: evita timeouts del batch LFS en el clone de Render sobre archivos pequeños (p. ej. `coach-mental-review-2026-11-09.pgn`).

### Changed

- Estadísticas Lichess: el sync y el analyze muestran cada 10 segundos cuántas partidas ya se procesaron. Si la descarga se corta, se reintenta hasta 5 veces desde la última partida recibida.
- PGM: los avisos de la partida van en un cartel sobre el tablero (jugada del GM, pista, comentario). La ayuda queda bajo demanda y ya no desplaza el tablero.
- PGM-FEAT-06: al terminar el recorrido, un resumen muestra el resultado histórico (incluida partida inconclusa), el puntaje del intento y el enlace al análisis.
- PGM-FEAT-07: se puede jugar de nuevo la misma partida. Cada intento queda guardado; el historial muestra el mejor puntaje.
- PGM-FEAT-08: al terminar, con dos o más intentos, el resumen muestra la evolución del puntaje (0–100) y el Δcp medio de cada intento.
- PGM-FEAT-09: el módulo queda en `/coach/pgm` (subnav «Jugar como GM»), con API `/api/v1/pgm` e intentos en `pgm_attempts`. La biblioteca usa `PGM_LIBRARY_OWNER_USER_ID`.
- Comentarios (`/feedback`): tras enviar, se muestra el número de reporte (`#N`) como texto, sin enlace a GitHub (**FEAT-129**, extiende FEAT-121).
- Comentarios: confirmación cerrar/reabrir con `CoachConfirmBadge` y avisos del hilo con `CoachStatusBadge` (mismo patrón que Partidas).

### Added

- El gráfico del análisis liviano queda en el navegador. Al recargar la partida se muestra sin volver a ejecutar el motor (FEAT-132, #325).
- En pantalla completa, el panel PGN se oculta con «Ocultar panel PGN», a la izquierda de «Guardar estudio». El icono de la barra lo vuelve a mostrar (FEAT-133, #325).
- Coach (`/coach`) abre el análisis completo de la última partida, con el subtítulo «Última partida» (FEAT-116, #321).
- Estudios (`/coach/estudios`): cuadrícula de hasta 3 columnas con el nombre y la cantidad de capítulos. Al elegir uno se abre el primer capítulo, con lista y navegación entre capítulos. Se puede filtrar por nombre parcial y por cantidad de capítulos (FEAT-110, FEAT-131, #320).
- FEAT-109: al importar un PGN se puede indicar el título del estudio y una descripción. El título queda en `StudyName` y la descripción, como comentario de la posición inicial.
- FEAT-107 y FEAT-108: en el análisis, la pestaña Referencias (después de Motor) guarda notas con formato y enlaces. FEAT-106 queda cancelado.
- En el análisis de una partida se elige el POV (blancas o negras) antes del análisis profundo. El job usa ese jugador y reemplaza las jugadas críticas anteriores de esa partida.
- MENT-BUG-04: las candidatas D1–D5 describen el tipo de jugada, conservan el orden del motor y pueden quedar sin determinar.
- MENT-BUG-05: E10 solo dice que las candidatas están cerca cuando hay scores comparables, con POV y profundidad.
- MENT-FEAT-01: en Mental 1600 se puede anotar el juicio humano (tranquila, pausa o forzada), el motivo, las candidatas y el desacuerdo con el modelo. Cada nota queda con la FEN y la versión de reglas; una nota nueva no borra la anterior ni corrige el modelo.
- MENT-FEAT-02: Mental 1600 separa el ejercicio (amenaza, candidatas y elección) de la revisión posterior (jugada de la partida, eval y motor). Esa revisión no cambia el diagnóstico previo.
- MENT-FEAT-20…26: el roadmap deja prevista la revisión guiada de posiciones críticas, todavía sin implementar.
- Módulo PGM (jugar como GM), avance conjunto **PGM-FEAT-00…05**: catálogo `/coach/pgm`, partida en `/coach/pgm/play/:gameId`, validación contra el PGN, pistas, comentarios del ply y puntaje 0–100. Queda en un solo PR hasta que el módulo esté listo para integrarse junto (PGM-FEAT-00…09).
- Comentarios: **Historial de reportes** con hilo y comentarios sincronizados con GitHub (**FEAT-123**); cualquier usuario autenticado puede leer y responder en reportes ajenos; API `GET/POST /api/feedback/issues`.
- Comentarios: administradores (cuenta o grupo con rol admin) pueden **cerrar/reabrir** reportes desde el hilo (**FEAT-124**); `PATCH /api/feedback/issues/{n}` y eventos en log de actividad.
- Comentarios: estados de flujo en español (Backlog, Por hacer, En curso, En revisión, Finalizado, No planeado, Duplicado) sincronizados con etiquetas `estado:*` en GitHub; selector solo para **admin de plataforma** (**FEAT-130**).
- Script de importación PGN Mentor curado (`import_pgm_mentor_curated.py`): enum de 26 GM, prioridad por comentarios en el PGN y lotes configurables hacia `coach_games` (base PGM-FEAT-10).

### Historial recuperado de Coach / ChessDash — hasta 2026-11-09

Se actualiza el historial desde el despliegue de Module 07 hasta la beta de Coach. Fuentes: [roadmap](docs/ai_chess_coach/roadmap/00-roadmap-index.md), [tracker de issues](docs/ai_chess_coach/roadmap/designs/issues-coach-move-classification-pedagogy-mini-plan.md) y metadatos de integración de GitHub. No se asigna una versión publicada nueva. Las fechas de integración de la tabla se expresan en UTC.

### Added

- En **Importar Partidas**, multiselect de **categorías** (varias etiquetas por partida al importar PGN, Lichess o Chess.com); overrides v2 y filtros de Partidas respetan varias categorías (FEAT-127). Se descarta FEAT-126 (combo Fuente).
- Cargar Posición permite guardar la posición (y variantes) en Partidas como estudio con FEN en el PGN, nombre de estudio editable (`StudyName`) y abrir el análisis completo (#267, FEAT-103).
- En el análisis de una partida, **Guardar en Partidas** en el panel PGN crea una partida de estudio desde la posición del cursor (con variantes que siguen desde ahí) (#267, FEAT-103).
- Los administradores consultan el checklist de ítems ⬜ Todo del roadmap en `/changelog/pendientes`; el enlace en `/changelog` solo se muestra con sesión admin (#267).
- Resumen compartible del roadmap en `/changelog/pendientes/resumen` y parser correcto de pendientes Sparring / análisis profundo (#268).
- Comentarios (`/feedback`) admite hasta 5 imágenes adjuntas con vista previa y confirmación post-envío sin formulario vacío (#275, FEAT-120, FEAT-121).
- Las imágenes de Comentarios se publican en el repo (`.feedback/attachments/`) para verse en el issue de GitHub; avisos si falta permiso `contents: write` (#275, FEAT-122).
- En Coach → Posición (FEN), una paleta de piezas permite armar el tablero por arrastre, actualizar el FEN y cargar posiciones no legales con validación relajada (#266, FEAT-039).
- Análisis con Stockfish WASM, clasificación por jugada y modelo mental 1600 (#156, #157); persistencia de clasificaciones y catálogo de partidas (#159, #161).
- Espacio de estudio, entrada FEN, navegación y gestión de partidas (#162, #163, #165–#174).
- Importación masiva PGN, Lichess y Chess.com; selección del punto de vista (#173, #176, #177, #181, #183).
- Biblioteca con campos de catálogo, ordenamiento, columnas configurables, categorías y ritmos (#187–#195, #203, #204).
- Comentarios y etiquetas por jugada, selector de coronación y persistencia/edición de estudios (#197, #198, #204, #214).
- Gestión de usuarios y roles (#211); estadísticas en la interfaz y persistidas en Postgres, comparación por color y cálculo bajo demanda (#218, #225).
- La etiqueta `beta-<commit>` abre este changelog (#228, #243, FEAT-111).
- Un administrador consulta en `/admin/activity` el log de login, logout, importación de partidas, solicitud de estadísticas y análisis profundo, con filtros por usuario, fechas y evento (#249, LOG-FEAT-09).
- Un usuario con sesión envía un fallo o una idea de mejora desde Comentarios (`/feedback`) y queda como issue de GitHub (#251, LOG-FEAT-10).
- Un administrador gestiona grupos en `/admin/groups`: alta y baja, miembros en dos paneles y roles del grupo. Al crear o editar un usuario se asigna un grupo (#256, LOG-FEAT-06).
- El módulo de reportes lista cada informe. Cada uno se descarga en Markdown o PDF. Ranking por ritmo muestra mínimo, promedio y máximo, el gráfico y el jugador elegido (#259, RPT-FEAT-01, RPT-FEAT-02, RPT-FEAT-03).
- Precisión por ritmo muestra la media de precisión general, apertura, medio juego y final. El combo incluye ritmos aunque falte el cálculo. Un botón calcula en segundo plano las partidas que no la tienen y avisa en las notificaciones (#260, RPT-FEAT-04, RPT-FEAT-10).
- Comparación con un rival muestra el ranking y la precisión de los dos en el mismo gráfico: azul el jugador y rojo el rival. Ocultar el módulo queda cancelado (RPT-FEAT-09) (#261, RPT-FEAT-05).
- Un administrador invita por email desde Usuarios, copia el enlace y la persona elige usuario y contraseña. Sin invitación no se crea cuenta (#264, LOG-FEAT-13).

### Changed

- El submenú Coach renombra «Posición (FEN)» a «Cargar Posición» (#266).
- `render.yaml` del static site `chessdash-frontend` usa `staticPublishPath: ./dist` y un rewrite catch-all `/*` para cuando exista Blueprint (#265).
- Análisis liviano activado por el usuario (#166); gráfico de evaluación, pantalla completa, controles y panel PGN (#194, #209, #212, #217).
- Marcas de estudio y análisis manual, filtros de importación/ritmo y búsqueda por estudio (#212, #215, #218, #224).
- La selección masiva muestra cuántas partidas están marcadas en esta página y en otras, y pide confirmación antes de cambiar categoría o fuente (#231).
- En Filtros avanzados, Jugador blancas, Jugador negras y Estudio buscan por nombre parcial, con mínimo de 3 caracteres. Fuente filtra por Torneo, Chess.com, Estudios, Lichess y el resto de categorías sin asignarlas (#244).
- En el tablero de análisis, un icono ejecuta el análisis profundo y muestra un spinner sin salir de esa pantalla (#245).
- El panel de jugadas críticas abre el criterio del listado: puntaje, niveles y los cuatro motivos. El MultiPV no elige esas jugadas (#246).
- La página `/changelog` muestra el archivo como documento: títulos, listas, enlaces y la tabla de pull requests (#255).

### Fixed

- Vite deduplica `react` / `react-dom` en dev para evitar `Invalid hook call` al arrancar la SPA (#275).
- Filtro avanzado en Partidas: nombres PGN con coma (`Fischer, Robert James`) coinciden por palabras sueltas y en cualquier orden (`Robert Fischer`; BUG-125).
- El modo crítico de Mental 1600 ya no depende de la jugada ya hecha. La diferencia de evaluación queda como revisión posterior (#235).
- S2 de Mental 1600 avisa solo si el rey de quien movió queda en jaque. Dar mate no dispara esa alerta (#234).
- Mental 1600 conserva la última jugada rival al evaluar los triggers. Sin esa jugada, una FEN sola no inventa la captura ni el tempo (#233).
- Mental 1600 mira ataques y defensas de ambos colores. Una pieza atacada y defendida no se presenta como material gratis (#232).
- Sincronización del cursor (#165), importación Lichess (#177), selección/configuración de base de datos (#178), exportación PGN con encabezados y carga desde FEN (#185), presentación del ECO (#188).
- Compilación frontend, dependencias y arranque de la API en Render, conexión a Neon y CORS (#210, #213, #215, #216, #219–#223).
- El tablero en pantalla completa queda dentro del viewport (#227).
- Al entrar a Partidas ya no se marcan todas las partidas; categoría, fuente, borrar y exportar usan solo las filas elegidas (#230).
- Un acceso directo a login, Partidas, análisis, FEN o configuración sirve la aplicación. Los assets publicados siguen como archivo; `/api` y las rutas desconocidas siguen en 404 (#241).

### Documentation

- Specs FEAT-120…127 en `docs/ai_chess_coach/roadmap/designs/` (120–122, 123–124, numeración 125, 126 cancelado, 127); índice de diseños actualizado.
- Resumen backlog del tracker UI: **FEAT-127** en Done (post-#278); **PGM-FEAT-01…10** en Todo; checklists regenerados.
- FEAT-123 / FEAT-124: spec de hilo de comentarios sincronizado con GitHub Issues y cierre/reapertura de issues por admin en Comentarios ([`feat-123-124-feedback-github-issues.md`](docs/ai_chess_coach/roadmap/designs/feat-123-124-feedback-github-issues.md); implementación pendiente, #275).
- FEAT-119: spec de jugadas en móvil por casilla origen y destino (tap), además de drag and drop (#266).
- El tutorial de Render documenta el fallback SPA sin Blueprint: regla `/*` → `/index.html` con **Rewrite** (no Redirect) y rutas de invitación/changelog/feedback (#265).
- Arquitectura de motores y análisis profundo (#164, #179); diseño de tutor opcional y antiimpulsividad (#199).
- Tracker de incidencias y protocolo de revisión de criticidad/candidatas (#175, #226). La restricción a rapid o ritmos más lentos es un requisito documentado pendiente de implementar; blitz y bullet se excluyen de la validación mental.
- Changelog de Coach con la tabla de pull requests (#228).
- Revisión Mental 1600, seguimiento M-11, feedback HITL y spec candidata de ejercitaciones: objetivos abiertos, fuentes de candidatas y fundamento por jugada (#229).
- Partidas públicas de la revisión mental y un solo tracker de issues (#239).
- El PGN de la revisión mental carga cada capítulo publicado completo, con variantes y comentarios (#244).
- La tabla de issues separa la prioridad del estado. Una candidata se marca con ✨ (#245).
- SPAR-21 documenta reentrenar errores propios con Maia usando los relojes originales de la partida (#238).
- BUG-103 registra que la descripción editada en Partidas vuelve a «Blancas vs Negras» al abrir la partida (#248). El PR #236 no se mergea.
- El tracker deja Prioridad como segunda columna y el estado como icono más nombre. El spec de ejercicios suma la exportación de partidas o estudios a alumnos o grupos (#250).

### Límites y trazabilidad

Integrado no significa validado de punta a punta en producción. **Reportes:** RPT-FEAT-01…05 integrados (#259–#261); informes RPT-FEAT-06…08 siguen pendientes. BUG-099, FEAT-100 y BUG-098 quedaron integrados (#230, #231, #241); el CDN aplica las rewrites de la SPA al sincronizar el Blueprint. El cálculo de estadísticas y los bugs o mejoras del modelo mental siguen en el tracker. El PR #178 no demuestra resuelto el bug de selección masiva reportado posteriormente. #199 y #226 documentan trabajo futuro y no implementan esas funciones.

#158 no se integró: su trabajo se dividió en #159–#164. #207 y #208 no tienen merge propio; el tracker atribuye su incorporación a #209. Se listan con su estado real para no confundir referencia documental con entrega integrada. Los títulos de la tabla conservan el texto de GitHub para facilitar auditoría.

| Fecha de merge (UTC) | PR | Tipo | Cambio registrado |
| --- | --- | --- | --- |
| 2026-12-28 | [#345](https://github.com/cmessoftware/chessinsightai/pull/345) | En revisión | Recupera en main BUG-137, FEAT-143, FEAT-144 y FEAT-145, que quedaron fuera al mergear las ramas apiladas. |
| 2026-12-28 | [#344](https://github.com/cmessoftware/chessinsightai/pull/344) | Cambio integrado | Se persiste la especificación técnica del pipeline Generator → Critic → HITL. |
| 2026-12-28 | [#343](https://github.com/cmessoftware/chessinsightai/pull/343) | Cambio integrado | FEAT-145: al escribir el nombre de un estudio, ofrece los estudios ya cargados. El merge quedó en la rama apilada. |
| 2026-12-28 | [#342](https://github.com/cmessoftware/chessinsightai/pull/342) | Cambio integrado | FEAT-144 documenta crear un estudio nuevo desde el listado de Estudios. Queda en Todo. El merge quedó en la rama apilada. |
| 2026-12-28 | [#341](https://github.com/cmessoftware/chessinsightai/pull/341) | Cambio integrado | FEAT-143: Nueva partida pide el nombre del estudio, igual que Cargar Posición. El merge quedó en la rama apilada. |
| 2026-12-28 | [#340](https://github.com/cmessoftware/chessinsightai/pull/340) | Cambio integrado | BUG-137: un FEN inválido deja el aviso en pantalla y la página no queda en negro. El merge quedó en la rama apilada. |
| 2026-12-24 | [#339](https://github.com/cmessoftware/chessinsightai/pull/339) | En revisión | FEAT-146: Cargar Posición usa un solo tablero, entre el FEN y los botones. |
| 2026-12-23 | [#338](https://github.com/cmessoftware/chessinsightai/pull/338) | En revisión | EX-FEAT-01: el instructor copia partidas o un estudio a la biblioteca de sus alumnos. |
| 2026-12-23 | [#337](https://github.com/cmessoftware/chessinsightai/pull/337) | En revisión | LOG-FEAT-07 suma el rol instructor y la gestión de sus grupos de alumnos. |
| 2026-12-22 | [#335](https://github.com/cmessoftware/chessinsightai/pull/335) | En revisión | SPAR-22 y SPAR-23 guardan el tiempo de Maia y esperan antes de mostrar la jugada. La rama también recoge FEAT-141, ya en main. |
| 2026-12-21 | [#335](https://github.com/cmessoftware/chessinsightai/pull/335) | En revisión | SPAR-04…14 y SPAR-27 suman sesiones, juego, análisis, modos y suspender partidas sin ritmo. |
| 2026-12-19 | [#335](https://github.com/cmessoftware/chessinsightai/pull/335) | En revisión | SPAR-03 reaplica el adaptador Maia UCI, los presets de nivel y la cache con historial. |
| 2026-12-19 | [#336](https://github.com/cmessoftware/chessinsightai/pull/336) | En revisión | La lista de capítulos de un estudio muestra 5 capítulos por página. FEAT-141. |
| 2026-12-15 | [#327](https://github.com/cmessoftware/chessinsightai/pull/327) | En revisión | SPAR-02 reaplica las tablas de sesión, jugada y predicción. La migración queda detrás de `20261203_000001`. |
| 2026-12-15 | [#326](https://github.com/cmessoftware/chessinsightai/pull/326) | En revisión | SPAR-01 se reaplica sobre el main actual: OpenSpec de Maia-3, variables `MAIA_*` y runbook. #200, #201, #202, #205 y #206 quedan cerrados sin merge. |
| 2026-12-19 | [#334](https://github.com/cmessoftware/chessinsightai/pull/334) | En revisión | Los símbolos del listado PGN usan los mismos colores que el glifo del tablero. FEAT-140. |
| 2026-12-19 | [#333](https://github.com/cmessoftware/chessinsightai/pull/333) | En revisión | Los capítulos de un estudio conservan su PGN y se pueden editar, borrar, reordenar y ampliar. BUG-136. FEAT-136…139. |
| 2026-12-18 | [#332](https://github.com/cmessoftware/chessinsightai/pull/332) | En revisión | El resumen del backlog queda alineado con las filas hasta FEAT-135. |
| 2026-12-17 | [#330](https://github.com/cmessoftware/chessinsightai/pull/330) | En revisión | En el historial de Comentarios, «Solo míos» deja los reportes del usuario de la sesión. FEAT-128. |
| 2026-12-16 | [#329](https://github.com/cmessoftware/chessinsightai/pull/329) | En revisión | El tracker de UI queda ordenado del 1 al 135 y la importación de Lichess conserva el ritmo. BUG-134. FEAT-135. |
| 2026-12-12 | [#325](https://github.com/cmessoftware/chessinsightai/pull/325) | En revisión | El gráfico del análisis liviano sobrevive a un refresco y, en pantalla completa, el panel PGN se oculta desde el propio panel. FEAT-132 y FEAT-133. |
| 2026-12-11 | [#324](https://github.com/cmessoftware/chessinsightai/pull/324) | En revisión | El tablero jugable acepta origen y destino con un toque, además del arrastre. FEAT-119. El resumen de feats genéricos sigue hasta FEAT-131. |
| 2026-12-10 | [#323](https://github.com/cmessoftware/chessinsightai/pull/323) | En revisión | El listado de jugadas críticas dice «Sin puntaje» cuando falta el dato y conserva el cero explícito. BUG-118. |
| 2026-12-10 | [#321](https://github.com/cmessoftware/chessinsightai/pull/321) | En revisión | Coach abre el análisis completo de la última partida. FEAT-116. |
| 2026-12-10 | [#320](https://github.com/cmessoftware/chessinsightai/pull/320) | En revisión | El roadmap de Estudios recoge FEAT-088, FEAT-104 y FEAT-107…109 como Done, y FEAT-106 como Cancelado. |
| 2026-12-10 | [#320](https://github.com/cmessoftware/chessinsightai/pull/320) | En revisión | Estudios lista los estudios en una cuadrícula y filtra por nombre y cantidad de capítulos. FEAT-110 y FEAT-131. |
| 2026-12-10 | [#319](https://github.com/cmessoftware/chessinsightai/pull/319) | En revisión | Al importar un PGN se puede guardar el título del estudio y una descripción inicial. FEAT-109. FEAT-108 queda como el mismo campo que FEAT-107. |
| 2026-12-10 | [#318](https://github.com/cmessoftware/chessinsightai/pull/318) | En revisión | En el análisis, Referencias guarda notas con formato y enlaces. FEAT-108 es el mismo campo. FEAT-106 queda cancelado. |
| 2026-12-09 | [#315](https://github.com/cmessoftware/chessinsightai/pull/315) | En revisión | El sync de Lichess avisa el avance cada 10 segundos y reintenta hasta 5 veces si la descarga se corta. |
| 2026-12-08 | [#314](https://github.com/cmessoftware/chessinsightai/pull/314) | En revisión | Las variantes del panel PGN muestran blanca y negra en la misma fila que la línea principal. |
| 2026-12-04 | [#309](https://github.com/cmessoftware/chessinsightai/pull/309) | En revisión | En el análisis de una partida se elige el POV antes del análisis profundo, y el job reemplaza las jugadas críticas de esa partida. |
| 2026-12-05 | [#311](https://github.com/cmessoftware/chessinsightai/pull/311) | En revisión | BUG-131 (#306): una partida con análisis incompleto se puede borrar o volver a encolar. |
| 2026-12-03 | [#308](https://github.com/cmessoftware/chessinsightai/pull/308) | En revisión | MENT-BUG-04/05 y MENT-FEAT-01/02 en un solo PR: taxonomía de candidatas, cercanía real de evals, notas humanas y ejercicio separado de la revisión. MENT-FEAT-20…26 quedan en el roadmap. |
| 2026-12-03 | [#307](https://github.com/cmessoftware/chessinsightai/pull/307) | En revisión | MENT-BUG-07: el panel mental muestra FEN, turno, jugada y fuente, y avisa si el tablero o el cursor no coinciden. |
| 2026-12-02 | [#301](https://github.com/cmessoftware/chessinsightai/pull/301) | En revisión | PGM-FEAT-07…09: reintentos con mejor puntaje, gráfico de evolución y carcasa del módulo. Sigue en el mismo PR hasta integrar el módulo junto. |
| 2026-11-30 | [#301](https://github.com/cmessoftware/chessinsightai/pull/301) | En revisión | Módulo PGM (FEAT-00…05): catálogo, partida, pistas y puntaje. Integrar junto cuando el módulo esté listo; siguen FEAT-06…09. |
| 2026-11-30 | [#302](https://github.com/cmessoftware/chessinsightai/pull/302) | En revisión | Login: aviso de conexión si el servicio no responde, sin mostrar el error interno. |
| 2026-11-26 | [#298](https://github.com/cmessoftware/chessinsightai/pull/298) | En revisión | FEAT-130: estados de flujo en Comentarios (admin plataforma); badges en hilo. Apilado FEAT-124 si falta en `main`. |
| 2026-11-26 | [#294](https://github.com/cmessoftware/chessinsightai/pull/294) | Cambio integrado | FEAT-124: cerrar/reabrir reportes (admin o grupo admin). |
| 2026-11-26 | [#292](https://github.com/cmessoftware/chessinsightai/pull/292) | Cambio integrado | FEAT-123: Mis reportes, hilo y comentarios en Comentarios (proxy GitHub). |
| 2026-11-26 | [#288](https://github.com/cmessoftware/chessinsightai/pull/288) | Cambio integrado | Comentarios: `#N` de reporte sin enlace a GitHub (**FEAT-129**, deriva FEAT-121). |
| 2026-11-26 | [#286](https://github.com/cmessoftware/chessinsightai/pull/286) | Corrección integrada | PGN de `docs/` fuera de Git LFS para evitar timeout en clone/deploy de Render. |
| 2026-11-25 | [#285](https://github.com/cmessoftware/chessinsightai/pull/285) | Documentación | Specs FEAT-120…127 en diseños UI; índice y enlaces tracker. |
| 2026-11-25 | [#284](https://github.com/cmessoftware/chessinsightai/pull/284) | Documentación | Resumen backlog tracker: FEAT-127 Done, PGM-FEAT en Todo; sync checklist. |
| 2026-11-23 | [#275](https://github.com/cmessoftware/chessinsightai/pull/275) | Cambio integrado | Comentarios con imágenes (FEAT-120), confirmación post-envío (FEAT-121) e imágenes en GitHub vía Contents API (FEAT-122). |
| 2026-11-20 | [#277](https://github.com/cmessoftware/chessinsightai/pull/277) | Cambio integrado | Filtro avanzado Partidas: nombres PGN por tokens y orden libre (BUG-125). |
| 2026-11-19 | [#268](https://github.com/cmessoftware/chessinsightai/pull/268) | Cambio integrado | Checklist roadmap: vista resumen (`/changelog/pendientes/resumen`) y parser Sparring/DEEP (5 columnas). |
| 2026-11-19 | [#267](https://github.com/cmessoftware/chessinsightai/pull/267) | Cambio integrado | FEAT-103 (guardar estudio desde Cargar Posición y desde análisis); checklist roadmap pendiente para admin (`/changelog/pendientes`). |
| 2026-11-19 | [#266](https://github.com/cmessoftware/chessinsightai/pull/266) | Cambio integrado | Posición (FEN): paleta de piezas por arrastre y carga de posiciones no legales (FEAT-039). |
| 2026-11-19 | [#265](https://github.com/cmessoftware/chessinsightai/pull/265) | Documentación | Tutorial Render: fallback SPA sin Blueprint (Rewrite `/*`) y catch-all en render.yaml para futuro Blueprint. |
| 2026-11-18 | [#264](https://github.com/cmessoftware/chessinsightai/pull/264) | Cambio integrado | Acceso por invitación: el admin invita por email y la persona crea su cuenta con el enlace. |
| 2026-11-14 | [#261](https://github.com/cmessoftware/chessinsightai/pull/261) | Cambio integrado | Comparación con un rival superpone las curvas del jugador y del rival. Ocultar el módulo queda cancelado. |
| 2026-11-13 | [#260](https://github.com/cmessoftware/chessinsightai/pull/260) | Cambio integrado | Precisión por ritmo muestra las medias de chess_statistics y calcula en segundo plano las partidas que todavía no la tienen. |
| 2026-11-13 | [#259](https://github.com/cmessoftware/chessinsightai/pull/259) | Cambio integrado | El módulo de reportes abre cada informe, lo descarga en Markdown o PDF y muestra el ranking por ritmo. |
| 2026-11-12 | [#256](https://github.com/cmessoftware/chessinsightai/pull/256) | Cambio integrado | Un administrador gestiona grupos, sus miembros y sus roles. Un usuario pertenece a un solo grupo. |
| 2026-11-12 | [#255](https://github.com/cmessoftware/chessinsightai/pull/255) | Cambio integrado | La página de changelog muestra el Markdown con títulos, listas, enlaces y la tabla. |
| 2026-11-11 | [#250](https://github.com/cmessoftware/chessinsightai/pull/250) | Documentación | Prioridad queda como segunda columna y el estado como icono más nombre. El spec de ejercicios suma exportar partidas o estudios. |
| 2026-11-12 | [#251](https://github.com/cmessoftware/chessinsightai/pull/251) | Cambio integrado | Un bug o una sugerencia enviados desde `/feedback` se abren como issue de GitHub. |
| 2026-11-11 | [#249](https://github.com/cmessoftware/chessinsightai/pull/249) | Cambio integrado | El admin ve la actividad de usuarios: login, logout, importación, estadísticas y análisis profundo. |
| 2026-11-10 | [#248](https://github.com/cmessoftware/chessinsightai/pull/248) | Documentación | BUG-103 queda en el tracker. El #236 no se mergea: su diff reescribía un tracker viejo. |
| 2026-11-10 | [#238](https://github.com/cmessoftware/chessinsightai/pull/238) | Documentación | SPAR-21: reentrenar errores propios con Maia y los relojes originales de la partida. |
| 2026-11-10 | [#235](https://github.com/cmessoftware/chessinsightai/pull/235) | Cambio integrado | El modo crítico ya no depende de la jugada hecha. Esa diferencia queda como revisión posterior. |
| 2026-11-10 | [#234](https://github.com/cmessoftware/chessinsightai/pull/234) | Cambio integrado | S2 avisa solo si el rey de quien movió queda en jaque. Dar mate no dispara esa alerta. |
| 2026-11-10 | [#233](https://github.com/cmessoftware/chessinsightai/pull/233) | Cambio integrado | Los triggers de Mental 1600 reciben la última jugada rival. Una FEN sola no inventa la captura ni el tempo. |
| 2026-11-10 | [#232](https://github.com/cmessoftware/chessinsightai/pull/232) | Cambio integrado | Mental 1600 calcula ataques y defensas de ambos colores. Una pieza defendida no se presenta como material gratis. |
| 2026-11-09 | [#246](https://github.com/cmessoftware/chessinsightai/pull/246) | Cambio integrado | La ayuda de jugadas críticas explica el puntaje, los niveles y los cuatro motivos. |
| 2026-11-09 | [#245](https://github.com/cmessoftware/chessinsightai/pull/245) | Cambio integrado | El tablero de análisis ejecuta el análisis profundo con un icono y un spinner, sin ir a Partidas. La tabla de issues separa la prioridad. |
| 2026-11-09 | [#244](https://github.com/cmessoftware/chessinsightai/pull/244) | Cambio integrado | Jugador y estudio se buscan por nombre parcial. Fuente filtra por categoría sin asignarla. El PGN de revisión mental trae los capítulos completos. |
| 2026-11-09 | [#243](https://github.com/cmessoftware/chessinsightai/pull/243) | Cambio integrado | La etiqueta beta abre este changelog. El historial suma los pull requests mergeados hasta #241. |
| 2026-11-09 | [#241](https://github.com/cmessoftware/chessinsightai/pull/241) | Cambio integrado | Las rutas de la SPA sirven `index.html`. Assets, `/api` y rutas desconocidas siguen igual. |
| 2026-11-09 | [#231](https://github.com/cmessoftware/chessinsightai/pull/231) | Cambio integrado | Muestra el alcance de las partidas marcadas antes de cambiar categoría o fuente. |
| 2026-11-09 | [#239](https://github.com/cmessoftware/chessinsightai/pull/239) | Documentación | Publica partidas de la revisión mental y deja un solo tracker de issues. |
| 2026-11-09 | [#230](https://github.com/cmessoftware/chessinsightai/pull/230) | Cambio integrado | Al entrar a Partidas ya no se preseleccionan todas las partidas para edición masiva. |
| 2026-11-07 | [#229](https://github.com/cmessoftware/chessinsightai/pull/229) | Documentación | Revisión Mental 1600, seguimiento M-11, feedback HITL y ejercitaciones con objetivos abiertos, fuentes de candidatas y fundamento por jugada. |
| 2026-11-07 | [#228](https://github.com/cmessoftware/chessinsightai/pull/228) | Documentación | Recupera el changelog de Coach y lo enlaza con los pull requests del roadmap. |
| 2026-11-07 | [#227](https://github.com/cmessoftware/chessinsightai/pull/227) | Cambio integrado | El tablero de pantalla completa queda dentro del viewport. FEAT-038 queda en WIP. |
| 2026-11-06 | [#226](https://github.com/cmessoftware/chessinsightai/pull/226) | Documentación | Document beta issues and prepare mental-model instructor review |
| 2026-11-05 | [#225](https://github.com/cmessoftware/chessinsightai/pull/225) | Cambio integrado | Store Coach statistics in Postgres and compare both colors |
| 2026-11-04 | [#224](https://github.com/cmessoftware/chessinsightai/pull/224) | Cambio integrado | Ship Done catalog items for Render |
| 2026-11-04 | [#223](https://github.com/cmessoftware/chessinsightai/pull/223) | Cambio integrado | Allow the published Coach UI to call the API |
| 2026-11-03 | [#222](https://github.com/cmessoftware/chessinsightai/pull/222) | Cambio integrado | Install requests so Coach import can start |
| 2026-11-03 | [#221](https://github.com/cmessoftware/chessinsightai/pull/221) | Cambio integrado | Keep Coach startup from loading the course Lichess client |
| 2026-11-03 | [#220](https://github.com/cmessoftware/chessinsightai/pull/220) | Cambio integrado | Start the Coach API without the LLM analysis module |
| 2026-11-03 | [#219](https://github.com/cmessoftware/chessinsightai/pull/219) | Cambio integrado | Start the Render API without psycopg2 |
| 2026-11-03 | [#218](https://github.com/cmessoftware/chessinsightai/pull/218) | Cambio integrado | Show chess statistics, the board manual-analysis mark, and Partidas filters |
| 2026-11-02 | [#217](https://github.com/cmessoftware/chessinsightai/pull/217) | Cambio integrado | Show import progress, the fullscreen game title, and the move symbol on the piece |
| 2026-11-01 | [#216](https://github.com/cmessoftware/chessinsightai/pull/216) | Cambio integrado | Use psycopg 3 so the Render API can open Neon |
| 2026-11-01 | [#215](https://github.com/cmessoftware/chessinsightai/pull/215) | Cambio integrado | Partidas: manual analysis, PGN result, and API start on Render |
| 2026-11-01 | [#214](https://github.com/cmessoftware/chessinsightai/pull/214) | Cambio integrado | Coach study: blank game, header edit, variations, and comments |
| 2026-10-31 | [#213](https://github.com/cmessoftware/chessinsightai/pull/213) | Cambio integrado | Fix Render frontend TypeScript build |
| 2026-10-31 | [#212](https://github.com/cmessoftware/chessinsightai/pull/212) | Cambio integrado | Coach study marks and fullscreen controls |
| 2026-10-30 | [#211](https://github.com/cmessoftware/chessinsightai/pull/211) | Cambio integrado | LOG-FEAT-04: gestión de usuarios y roles (admin / user) |
| 2026-10-31 | [#210](https://github.com/cmessoftware/chessinsightai/pull/210) | Cambio integrado | fix(render): PyJWT and Coach API deps for Render |
| 2026-10-29 | [#209](https://github.com/cmessoftware/chessinsightai/pull/209) | Cambio integrado | Coach UI: FEAT-070–074 (gráfico, fullscreen, export PGN, ocultar panel) |
| 2026-10-28 | [#204](https://github.com/cmessoftware/chessinsightai/pull/204) | Cambio integrado | persist study PGN, variation edits, rhythm filters (FEAT-066 et al.) |
| 2026-10-28 | [#203](https://github.com/cmessoftware/chessinsightai/pull/203) | Cambio integrado | feat(coach): Partidas filters, corpus fuente, ECO opening (FEAT-063-065) |
| 2026-10-26 | [#199](https://github.com/cmessoftware/chessinsightai/pull/199) | Documentación | docs: tutor opcional, antiimpulsividad y práctica desde aperturas en sparring Maia |
| 2026-10-26 | [#198](https://github.com/cmessoftware/chessinsightai/pull/198) | Cambio integrado | feat(coach): FEAT-062 promotion piece picker |
| 2026-10-25 | [#197](https://github.com/cmessoftware/chessinsightai/pull/197) | Cambio integrado | feat(coach): FEAT-061 move comments and NAG labels |
| 2026-10-23 | [#196](https://github.com/cmessoftware/chessinsightai/pull/196) | Cambio integrado | Coach: FEAT-046/058/059, BUG-060, eval and Partidas UX |
| 2026-10-22 | [#195](https://github.com/cmessoftware/chessinsightai/pull/195) | Cambio integrado | feat(coach): FEAT-046/057 Partidas categories and config UI |
| 2026-10-22 | [#194](https://github.com/cmessoftware/chessinsightai/pull/194) | Cambio integrado | feat(coach): FEAT-047 cp eval line chart |
| 2026-10-22 | [#193](https://github.com/cmessoftware/chessinsightai/pull/193) | Cambio integrado | feat(FEAT-056): Ritmo column in Partidas |
| 2026-10-22 | [#192](https://github.com/cmessoftware/chessinsightai/pull/192) | Cambio integrado | feat(FEAT-055): Partida column white vs black only |
| 2026-10-22 | [#191](https://github.com/cmessoftware/chessinsightai/pull/191) | Cambio integrado | feat(FEAT-052): show/hide Partidas table columns |
| 2026-10-22 | [#190](https://github.com/cmessoftware/chessinsightai/pull/190) | Cambio integrado | feat(FEAT-035): captured pieces on Coach analysis board |
| 2026-10-22 | [#189](https://github.com/cmessoftware/chessinsightai/pull/189) | Cambio integrado | feat(FEAT-051): sort Coach Partidas table |
| 2026-10-22 | [#188](https://github.com/cmessoftware/chessinsightai/pull/188) | Cambio integrado | fix(FEAT-050): compact ECO column (URL values) |
| 2026-10-22 | [#187](https://github.com/cmessoftware/chessinsightai/pull/187) | Cambio integrado | feat(FEAT-050): catalog fields in Coach Partidas table |
| 2026-10-22 | [#185](https://github.com/cmessoftware/chessinsightai/pull/185) | Cambio integrado | feat(FEAT-031): PGN copy with headers; fix BUG-049 FEN study PGN |
| 2026-10-21 | [#184](https://github.com/cmessoftware/chessinsightai/pull/184) | Cambio integrado | FEAT-040/045: deprecate games navigator; edit Partida title and result |
| 2026-10-20 | [#183](https://github.com/cmessoftware/chessinsightai/pull/183) | Cambio integrado | Feature/11 148 feat 029 bulk pov |
| 2026-10-19 | [#182](https://github.com/cmessoftware/chessinsightai/pull/182) | Cambio integrado | Coach UX: BUG-044, FEAT-043/045 confirm badges and correspondence PGN |
| 2026-10-19 | [#181](https://github.com/cmessoftware/chessinsightai/pull/181) | Cambio integrado | feat(coach): FEAT-028 Chess.com bulk import, FEAT-036 game descriptions |
| 2026-10-19 | [#180](https://github.com/cmessoftware/chessinsightai/pull/180) | Cambio integrado | Feature/11 031 remove top import menu |
| 2026-10-18 | [#179](https://github.com/cmessoftware/chessinsightai/pull/179) | Documentación | docs(coach): spec unificada analisis profundo (posicion + partida) |
| 2026-10-16 | [#178](https://github.com/cmessoftware/chessinsightai/pull/178) | Cambio integrado | fix(coach): BUG-037 Partidas selection + API DB env |
| 2026-10-19 | [#177](https://github.com/cmessoftware/chessinsightai/pull/177) | Cambio integrado | fix(coach): FEAT-027 Lichess import hardening |
| 2026-10-16 | [#176](https://github.com/cmessoftware/chessinsightai/pull/176) | Cambio integrado | feat(coach): FEAT-027 bulk Lichess import |
| 2026-10-15 | [#175](https://github.com/cmessoftware/chessinsightai/pull/175) | Documentación | docs(coach): FEAT-026 tracker and fix issues table |
| 2026-10-15 | [#174](https://github.com/cmessoftware/chessinsightai/pull/174) | Cambio integrado | feat(coach): FEAT-026 Partidas action icons |
| 2026-10-15 | [#173](https://github.com/cmessoftware/chessinsightai/pull/173) | Cambio integrado | feat(coach): FEAT-025 bulk import Partidas (max 100) |
| 2026-10-15 | [#172](https://github.com/cmessoftware/chessinsightai/pull/172) | Cambio integrado | FEAT-024: link FEN to Posicion tab |
| 2026-10-15 | [#171](https://github.com/cmessoftware/chessinsightai/pull/171) | Cambio integrado | FEAT-023: copy FEN button under board |
| 2026-10-15 | [#170](https://github.com/cmessoftware/chessinsightai/pull/170) | Cambio integrado | FEAT-022: current FEN under board |
| 2026-10-15 | [#169](https://github.com/cmessoftware/chessinsightai/pull/169) | Cambio integrado | FEAT-020: copy main-line PGN from context menu |
| 2026-10-15 | [#168](https://github.com/cmessoftware/chessinsightai/pull/168) | Cambio integrado | FEAT-019: board focus arrow-key navigation |
| 2026-10-15 | [#167](https://github.com/cmessoftware/chessinsightai/pull/167) | Cambio integrado | FEAT-017: delete Coach games from Partidas |
| 2026-10-15 | [#166](https://github.com/cmessoftware/chessinsightai/pull/166) | Cambio integrado | FEAT-018: opt-in light WASM classification (Motor tab) |
| 2026-10-15 | [#165](https://github.com/cmessoftware/chessinsightai/pull/165) | Cambio integrado | BUG-016: cursor sync for advanced analysis + #158 split doc |
| 2026-10-15 | [#164](https://github.com/cmessoftware/chessinsightai/pull/164) | Documentación | PR E: Engine architecture and mini-plans (split #158) |
| 2026-10-15 | [#163](https://github.com/cmessoftware/chessinsightai/pull/163) | Cambio integrado | PR D: Coach nav, Partidas, and FEN entry (split #158) |
| 2026-10-15 | [#162](https://github.com/cmessoftware/chessinsightai/pull/162) | Cambio integrado | PR C: CoachStudyWorkspace (split #158) |
| 2026-10-14 | [#161](https://github.com/cmessoftware/chessinsightai/pull/161) | Cambio integrado | PR B (GC-1–GC-3): coach_games catalog and master games upsert |
| 2026-10-14 | [#160](https://github.com/cmessoftware/chessinsightai/pull/160) | Documentación | Docs: #158 split traceability and PR template |
| 2026-10-14 | [#159](https://github.com/cmessoftware/chessinsightai/pull/159) | Cambio integrado | PR A (SV-2): persist Coach WASM ply classifications |
| 2026-10-08 | [#157](https://github.com/cmessoftware/chessinsightai/pull/157) | Cambio integrado | Feature/11 117 mental 1600 wip |
| 2026-10-08 | [#156](https://github.com/cmessoftware/chessinsightai/pull/156) | Cambio integrado | Coach: client Stockfish WASM, move classification, and advanced analysis UI |
| 2026-09-27 | [#155](https://github.com/cmessoftware/chessinsightai/pull/155) | Cambio integrado | LS01-023: Stockfish-first eval policy and export metadata |
| 2026-09-28 | [#154](https://github.com/cmessoftware/chessinsightai/pull/154) | Cambio integrado | Coach unified import, analysis UI, and P0-1 CI |
| 2026-09-24 | [#153](https://github.com/cmessoftware/chessinsightai/pull/153) | Cambio integrado | Coach MVP local setup: Alembic imports and slim requirements |
| 2026-09-24 | [#152](https://github.com/cmessoftware/chessinsightai/pull/152) | Cambio integrado | S0 Module 07 MVP: schema, worker, Coach UI |

---

## [v0.1.138] - 2026-05-25

### Added
- **🎓 AI Engineering Course** (PR #95) - New learning material in `docs/courses/`:
  - AI Engineer roadmap with phase-by-phase learning plan
  - Three Jupyter notebooks: architecture overview, feature pipeline, dataset builder
  - SQLite migration script for portable course data
- **📊 Course Data Access Layer** (PR #97, #98) - Portable SQLAlchemy-based data layer:
  - `docs/courses/data_access/features_repository.py` - SQLAlchemy repository with SQLite default and optional PostgreSQL via `CHESS_COURSE_DB_URL`
  - `docs/courses/data_access/notebook_data_helper.py` - Helper utilities for notebooks
  - `docs/courses/dataset/build_training_dataset.py` - Standalone dataset builder module
  - `tests/docs_courses/test_course_data_access.py` - Test suite for data access layer
  - `tests/docs_courses/test_build_training_dataset.py` - Test suite for dataset builder
- **🗺️ AI Chess Coach Roadmap** (PR #98) - Phase 1–2 feature list at `docs/ai_chess_coach/roadmap/02-phase-1-2-feature-list.md`
- **📚 ML Theory & Analysis Docs** (PR #93) - New documentation organized by category:
  - `docs/ml_theory/ML_THEORETICAL_FRAMEWORK.md`
  - `docs/ml_analysis/ML_CURRENT_STATE_ANALYSIS.md`, `PAGES_ARCHITECTURE_ANALYSIS.md`, `ISSUE_21_COMPLETION_REPORT.md`
  - `docs/devops/DATASETS_VOLUMES_CONFIG.md`, `DOCKER_DEVELOPMENT_STRATEGY.md`, `MLFLOW_POSTGRES_INTEGRATION.md`
- **🔧 Copilot Instructions** (PR #94) - `.github/copilot-instructions.md` with project conventions
- **📋 Tesseract Setup Guide** - `INSTALL_TESSERACT_GUIDE.md` for OCR prerequisites

### Changed
- **🏷️ Project Renamed** (PR #93) - Project renamed from ChessTrainer to **CHESSINSIGHTAI** in README and description
- **📁 Docs Reorganization** (PR #99) - AI Coach and OCR docs moved into `docs/ai_chess_coach/`:
  - `AI_CHESS_COACH_TESTING_GUIDE.md`, `AI_COACH_CHECKLIST.md`, `AI_COACH_IMPLEMENTATION_GUIDE.md`, `AI_COACH_QUICKSTART.md`, `OCR_SETUP_GUIDE.md`
- **📓 Course Notebooks Updated** (PR #97, #98) - Notebooks aligned to use new portable data layer and normalized entry points
- **🗄️ Alembic Migrations** (PR #94) - Added multiple new schema migrations: batch tracking, users table, SHAP analysis tables, views, and merge heads

### Fixed
- **📐 Course README Placeholders** (PR #97) - Normalized script entry points and clarified placeholder values

### Technical Details
- **Version**: v0.1.138
- **PRs merged**: #93, #94, #95, #97, #98, #99
- **Branch**: `main`
- **Date range**: 2026-05-17 to 2026-05-25

---

## [v0.1.103] - 2026-03-26

### Added
- **Arquitectura Orquestada - Fase 0 Completada** - Documentación técnica completa para rediseño del módulo ai_chess_coach
- **Especificación Técnica** (`docs/arquitectura-orquestada/00-fase0-especificacion-tecnica.md`) - 1,200 líneas detallando:
  - 5 componentes arquitectónicos (Planner, Executor, Critic, Memory, Explainer)
  - 5 reglas de validación programáticas del Critic
  - Implementación completa de AnalyzeGameUseCase con Clean Architecture
  - Estrategia de testing, métricas y patrones de diseño
- **Interfaces y Schemas JSON** (`docs/arquitectura-orquestada/00-fase0-interfaces-json.md`) - 1,100 líneas con:
  - 7 schemas completos con validación (AnalysisOptions, AnalysisPlan, ExecutionResult, CriticResult, EnrichedResult, AnalysisReport, PlayerPatterns)
  - Modelos Pydantic con validadores personalizados
  - Ejemplos de uso y documentación OpenAPI
- **Plan de Migración** (`docs/arquitectura-orquestada/00-fase0-plan-migracion.md`) - 1,200 líneas cubriendo:
  - Estrategia de migración en 5 fases sin breaking changes
  - Implementación de dual write/read con feature flags
  - Migraciones Alembic para esquema v2.0
  - Plan de rollback y estrategia de pruebas
- **Diagramas de Arquitectura** (`docs/arquitectura-orquestada/00-fase0-diagramas-arquitectura.md`) - 930 líneas con 10 diagramas Mermaid:
  - Componentes (arquitectura de alto nivel con 4 capas)
  - Secuencia (flujo completo AnalyzeGameUseCase)
  - Flujo de datos (pipeline de transformación)
  - Base de datos (ERD con esquema v2.0)
  - Despliegue (topología Docker con puertos)
  - Estados del Critic (máquina de estados con validaciones)
  - Ciclo de vida (proceso end-to-end desde PGN hasta frontend)
  - Migración (timeline de 5 fases visualizado)
  - Dependencias (relaciones entre servicios)
  - Feature flags (control de rollback y versiones)
- **README Navegable** (`docs/arquitectura-orquestada/README.md`) - 350 líneas con índice de navegación y guía de referencia

### Changed
- **Issue Management** - Creados 6 issues para fases 0-5 (#85-90) del proyecto de Arquitectura Orquestada
- **Branch Strategy** - Creadas 6 ramas de feature para implementación por fases

### Fixed
- **Git Cleanup** - Eliminadas 10 ramas obsoletas de desarrollo anterior
- **Issue Organization** - Cerrados 10 issues legacy para mantener enfoque en nueva arquitectura

### Technical Details
- **Total Documentation**: ~4,400 líneas de especificación técnica
- **Branch**: `feature/arquitectura-orquestada-fase0-documentacion`
- **Commits**: 5 commits (b2c60c8, 58538fc, f678c97, 8f3d7f0, 1e8ec3d)
- **Issue Closed**: #85 - Fase 0: Documentación y Preparación
- **Architecture Pattern**: Clean Architecture + Planner/Executor/Critic/Memory/Explainer
- **Migration Strategy**: 5 phases with feature flags (ENABLE_ORCHESTRATED_ANALYSIS, ENABLE_DUAL_WRITE, PREFER_VERSION)
- **Design Patterns**: Use Case, Strategy, Chain of Responsibility, Builder, Repository, Facade

### Next Steps
- **Fase 1**: Implementación de Planner + Executor + Memory (Issue #86)
- **Database**: Crear migraciones Alembic para tablas move_analyses y player_patterns
- **Services**: Implementar PlannerService, ExecutorService, MemoryService con feature flags
- **Testing**: Unit tests e integration tests para flujo Planner → Executor → Memory

---

## [v0.1.108] - 2026-03-26

### Added
- **Arquitectura Orquestada - Fase 1 Completada** - Implementación core de Planner, Executor y Memory con ~1,650 líneas de código
- **Database Migration** (`alembic/versions/d65ac6f4b42a_add_move_analyses_and_player_patterns_.py`) - Migración completa con:
  - Tabla `move_analyses` (25 columnas): game_id, player_id, ply, move_san, FENs, evaluaciones engine, features JSONB, tactical_tags[], ML predictions, RAG context JSONB, explanation, critic validation, metadata
  - Tabla `player_patterns` (11 columnas): player_id UNIQUE, estadísticas agregadas, error_distribution JSONB, frequent_tactics JSONB, weak_phases[], phase_error_rates JSONB, improvement_trend, error_clusters JSONB
  - 7 índices optimizados (game_ply composite, player_created DESC, version, ml_prediction, critic_consistent, player_patterns_last_updated)
  - 6 constraints (CHECK para confidence/score 0-1, UNIQUE game_id+ply+version)
  - Foreign keys con CASCADE delete desde games/users
  - Rollback completo en downgrade()
- **Pydantic Schemas** (`src/ai_coach/orchestrated/schemas.py`) - 7 modelos con validación (~420 líneas):
  - `AnalysisOptions`: depth (10-40, múltiplo de 5), enable_ml/rag/cv, elo_threshold (800-3000), focus_mode enum (critical/full/tactical/positional)
  - `AnalysisPlan`: game_id UUID, target_moves, analysis_modes, priorities dict, metadata
  - `ExecutionResult`: Análisis completo con engine evals, features dict, phase enum, MLPrediction opcional, RAGContext opcional, auto score_diff @validator
  - `CriticResult`: is_consistent bool, confidence (0-1), ValidationIssue list, passed/failed rules, @validator previene consistencia con errores
  - `EnrichedResult`: Wrapper de execution + explanation + critique, @property helpers (is_high_quality >0.85, requires_review <0.70)
  - `AnalysisReport`: Reporte a nivel de partida con enriched_results[], @property consistency_rate y avg_confidence
  - `PlayerPatterns`: Estadísticas agregadas (error_distribution, frequent_tactics, weak_phases, trends)
  - Todos con Config.schema_extra examples y validadores de negocio
- **PlannerService** (`src/ai_coach/orchestrated/planner_service.py`) - 300 líneas, decisión de QUÉ analizar:
  - `build_plan()`: Entry point con AnalysisOptions → AnalysisPlan
  - Identificación de momentos críticos con scoring basado en 5 criterios:
    * Eval swing (>100cp=10pts, 50-100cp=5pts, 20-50cp=2pts)
    * Material change (<-200=8pts, <-100=4pts)
    * Tactical tags (2pts cada uno)
    * Error labels (blunder=10pts, mistake=7pts, inaccuracy=4pts)
    * Phase adjustment según focus_mode
  - 4 focus modes (critical=threshold 5 max 20 moves, full=0/200, tactical=3/30, positional=4/25)
  - Asignación de prioridades (high/medium/low) por move
  - Logging extensivo (info/debug) con tiempos y estadísticas
- **ExecutorService** (`src/ai_coach/orchestrated/executor_service.py`) - 450 líneas async, producción de EVIDENCIA:
  - `async execute()`: Loop principal iterando target_moves del plan
  - Pipeline de 4 pasos por movimiento:
    1. Engine analysis (bloqueante) - eval_before/after, score_diff, best_move/line, tactical_tags
    2. Feature extraction (depende de engine) - king_safety, material_balance, center_control, piece_activity
    3. ML + RAG en paralelo con `asyncio.gather(*tasks, return_exceptions=True)` - MLPrediction + RAGContext
    4. Ensamblaje de ExecutionResult con toda la evidencia
  - Placeholders (TODO) para integración con servicios reales (AnalysisService, FeatureService, ChessErrorPredictor, RAG)
  - Error handling robusto (try/except con continue-on-error)
  - CV support opcional en constructor
  - Logging detallado por paso con tiempos de ejecución
- **MemoryService** (`src/ai_coach/orchestrated/memory_service.py`) - 480 líneas async, persistencia de RESULTADOS:
  - Dual-write strategy con feature flags (ENABLE_DUAL_WRITE default=true, PREFER_VERSION default=v2.0)
  - `async store_move_analysis()`: Guarda EnrichedResult con dual-write v2.0 + v1.0 opcional
  - `async _store_v2_move_analysis()`: INSERT masivo en move_analyses (30 parámetros) con SQLAlchemy text() y JSONB
  - `async update_player_patterns()`: Agregación + UPSERT con ON CONFLICT(player_id) DO UPDATE
  - `_compute_player_statistics()`: Calcula error_distribution, frequent_tactics (top 10), weak_phases (error_rate >0.15), phase_error_rates, improvement_trend, recent_avg_error_rate
  - `async get_player_patterns()`: SELECT con lookback_days filter (default 30)
  - Placeholder para _store_v1_move_legacy() (backward compatibility)
  - Manejo de sesiones async con commits explícitos

### Changed
- **Module Structure** - Nuevo paquete `src/ai_coach/orchestrated/` con __init__.py exportando schemas públicos
- **Architecture** - Implementación completa del patrón Clean Architecture especificado en Fase 0
- **Async/Await** - Executor y Memory completamente asíncronos para escalabilidad
- **Parallelization** - ML + RAG ejecutan en paralelo reduciendo latencia por movimiento

### Technical Details
- **Total Code**: ~1,650 líneas de producción (migration 170, schemas 420, planner 300, executor 450, memory 480)
- **Branch**: `feature/arquitectura-orquestada-fase1-planner-executor`
- **Commits**: 2 feat commits (c6c4ca9 migration+schemas+planner, 4c28cb4 executor+memory)
- **Version**: v0.1.108-4c28cb4
- **Issue**: #86 - Fase 1: Planner + Executor + Memory (core completado)
- **Design Patterns**: Strategy, Async/Await, Feature Toggle, Repository (implicit), Chain of Responsibility (pipeline)
- **Testing Strategy**: Placeholders in place for pytest unit/integration tests
- **Performance**: asyncio.gather() parallelization reduces analyze time, async I/O for database operations

### Next Steps
- **Testing**: Crear pytest suite (unit tests para cada service, integration test e2e Planner→Executor→Memory)
- **Integration**: Reemplazar placeholders con servicios reales (AnalysisService, FeatureSummarizer, ChessErrorPredictor, RAG)
- **Fase 2**: Implementar CriticService con 5 reglas de validación programáticas (Issue #87)
- **Fase 3**: ExplainerService (LLM) + RAG improvements (Issue #88)

---

## [v0.1.43] - 2025-06-30

### Added
- **Documentation Structure Enhancement** - Comprehensive documentation improvements addressing issue #62
- **Spanish Language Documentation** - Complete Spanish versions for all major documentation files:
  - `src/architecture_es.md` - System architecture diagram and explanations in Spanish
  - `tests/README.md` - Complete testing guide with runner documentation in Spanish
  - `DATASETS_VOLUMES_CONFIG_es.md` - Docker volumes configuration for dataset sharing in Spanish
- **Documentation Index** - Organized navigation structure replacing requirements sections in both VERSION_BASE files
- **Docker Installation References** - Clear references to automatic dependency installation via:
  - `Dockerfile` - Main application container setup
  - `dockerfile.notebooks` - Jupyter environment setup
  - `requirements.txt` - Complete Python dependencies
  - `docker-compose.yml` - Container orchestration

### Changed
- **VERSION_BASE Files Restructured** - Documentation index now serves as primary navigation replacing basic requirements section
- **Cross-Reference Enhancement** - Better organization and linking between English and Spanish documentation versions
- **Issue Management Optimization** - Removed #MIGRATED-TODO keys from English version to prevent duplicate GitHub issues

### Fixed
- **Docker Build Issues** - Resolved pytest package installation error in Dockerfile (issue #62)
- **Documentation Organization** - Logical categorization into Core Documentation, Configuration, Architecture, Testing, and Reports sections

### Technical Details
- **Commit**: `6f8d69b6fa66173cf4e4e13d385fc061fef7ca02`
- **Author**: Sergio Salanitri
- **Date**: Mon Jun 30 15:06:47 2025 -0300
- **Branch**: `62-compartir-datasets-ente-containers`

---

## Previous Versions

### [v0.1.42] - 2025-06-30
- **Fixed Docker build**: Remove pytest packages from apt-get install
- **Resolved build error**: 'E: Unable to locate package pytest'
- **Technical Details**: Commit `e6619b7` - Fixes #62, moved pytest packages to pip installation

### [v0.1.41] - 2025-06-30
- **Git LFS Configuration**: Added Docker Git LFS support and selective volume sharing
- **Docker Updates**: Enhanced dockerfile and dockerfile.notebooks with proper Git LFS installation
- **Documentation**: Created comprehensive dataset volume sharing documentation
- **Windows Support**: Added Windows setup guide and LFS usage documentation
- **Volume Sharing**: Updated docker-compose.yml for selective export/models sharing between containers

### [v0.1.40] - 2025-06-30
- **Source Parameter Support**: Added source parameter in feature generation process (issue #59)
- **Testing Enhancements**: Associated tests for source parameter functionality
- **Feature Filtering**: Added filter by source in generate_feature process (issue #56)
- **Bug Fixes**: Fixed max-games control failure

### [v0.1.39] - 2025-06-29
- **PostgreSQL Migration**: Migrated entire system from SQLite to PostgreSQL
- **Testing Suite**: Added comprehensive tests for analyze_tactics_parallel
- **Requirements Update**: Updated requirements.txt with all references (app, notebooks, and tests)
- **Pipeline Improvements**: Enhanced analyze_tactics process with fixes and optimizations

### [v0.1.38] - 2025-06-26
- **Git LFS Setup**: Configured Git LFS for large files and processed games
- **Performance**: Optimized storage for large dataset files

## Major Releases

### [v0.2] - 2025-06-14
- **Major Version Update**: New stable version with enhanced features
- **Commit**: `09eacce` - Significant system improvements and optimizations

### [v0.1] - 2025-05-31  
- **Initial Stable Release**: Backend stabilization and core functionality
- **Training Dataset**: Successfully generating training_dataset.csv
- **Commit**: `30f47e3` - First stable version with working training dataset generation

## Recent Feature Development (June 2025)

### Dataset and Source Management
- **Multi-source Support**: Enhanced support for multiple datasets (issue #8)
- **Source Filtering**: Improved feature generation with source-based filtering
- **Data Processing**: Optimized pipeline for different data sources

### Infrastructure and DevOps  
- **Docker Optimization**: Complete containerization with Git LFS support
- **PostgreSQL Migration**: Full database migration from SQLite to PostgreSQL
- **Volume Sharing**: Intelligent dataset sharing between containers
- **Testing Framework**: Comprehensive test suite implementation

### Documentation and Localization
- **Bilingual Documentation**: Complete Spanish translations for all major docs
- **Architecture Documentation**: Detailed system architecture diagrams
- **Testing Guides**: Comprehensive testing documentation and runner guides
- **Installation Automation**: Docker-first approach with automatic dependency management

<!-- Template for future entries:

## [Unreleased]

### Added
### Changed  
### Deprecated
### Removed
### Fixed
### Security

-->
