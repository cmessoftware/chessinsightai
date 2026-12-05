# ChessDash — Optimización de accesos PostgreSQL y transferencia Neon

**ID:** DB-OPT-01 · **Estado:** Propuesta para implementación · **Prioridad:** P0 operativa
**Baseline de auditoría:** `c9ad0cbb2d5344066eee3c44d2af85da1c4dec3c` (main).
**Contexto:** se agotó la cuota Free de 5 GB de transferencia mensual de Neon según el reporte del usuario; la aplicación quedó inaccesible. No se dispone todavía de telemetría de producción para atribuir el consumo a endpoints concretos.

## 1. Prompt para Cursor

Actuá como ingeniero senior de performance full-stack (React, FastAPI, SQLAlchemy, PostgreSQL). Implementá este plan incrementalmente, respetando las convenciones del repositorio y las reglas de `.cursor/rules`. Primero verificá la rama actual, los archivos y los contratos vigentes; las referencias corresponden al baseline auditado y pueden haber cambiado.

Objetivo principal: reducir los bytes transferidos **desde Neon a FastAPI**, no solamente el JSON HTTP, sin degradar las funcionalidades pedagógicas de ChessDash ni alterar la precisión del análisis de partidas. Objetivo secundario: permitir autosuspend y limitar actividad de cómputo innecesaria.

Antes de modificar código, presentá un inventario de endpoints, consumidores, SQL generado y plan de implementación. Ejecutá primero el baseline reproducible local. Implementá y probá una tarea o grupo coherente por PR, con evidencia antes/después; no marques tareas Done sin pasar sus criterios. No hagas merge automático, despliegues, cambios de plan Neon, migraciones destructivas ni cambios de cuotas sin autorización explícita. No uses datos de usuarios reales para pruebas ni imprimas PGN, tokens, credenciales o payloads privados en logs. No introduzcas Redis ni nuevas dependencias de infraestructura en la primera fase.

## 2. Hallazgos de auditoría y causas

Referencias al commit auditado (relativas a la raíz del repositorio):

| ID | Evidencia | Efecto |
| --- | --- | --- |
| DB-01 | `src/frontend/src/components/coach/CoachGamesPanel.jsx:836-854`; `src/frontend/src/pages/CoachJobsPage.jsx:142-160`: `Promise.all([listJobs(), listGames(...)])` cada 5 s | Dos requests cada 5 s aunque no haya cambios ni jobs activos; repetición de catálogo e historial |
| DB-02 | `CoachGamesPanel.jsx`: `COACH_GAMES_PAGE_SIZE = 20`, paginación por `sortedGames.slice()`; `src/frontend/src/services/module07Service.js:175-180` descarta total; `src/api/routers/module07.py:432-515` soporta limit/offset | Paginación visual no limita por defecto las filas recuperadas por SQL |
| DB-03 | `src/modules/module07/repository.py:277-299`: entidades completas, join Games, joinedload analysis_job y master_game; `src/api/routers/module07.py:152-217` excluye PGN de JSON por defecto | El PGN puede viajar por el protocolo PostgreSQL aunque no aparezca en HTTP |
| DB-04 | `src/frontend/src/components/shared/NotificationBell.jsx:34-50` polling 10 s; `src/frontend/src/services/notificationService.js:13-25` declara limit=20 sin enviarlo; `src/api/routers/features.py:548-595` usa .all() | Recuperación repetida del historial completo; endpoint unread también devuelve filas, no únicamente el conteo |
| DB-05 | `repository.py:255-274` joinedload(Module07AnalysisJob.games); `src/api/models/module07_models.py:94-124` master_game lazy="joined"; `src/api/models/database_models.py:130-141` Games.pgn Text; `module07.py:239-250` serializa solo game_ids | Posible eager load encadenado de PGN al consultar estados de jobs; validar SQL compilado |
| DB-06 | `src/api/main.py:143-192`: /health intenta SELECT 1 y consulta Ollama | Si el monitor usa esta ruta periódicamente puede impedir autosuspend; frecuencia real y comportamiento de SELECT 1 según versión SQLAlchemy pendientes de verificar |
| DB-07 | `src/api/database.py:23-35`, `src/db/session.py`, `src/db/database.py` y `src/db/db_utils.py` crean motores | Riesgo de pools independientes en procesos activos; no todos los módulos necesariamente participan en producción |
| DB-08 | `src/frontend/src/pages/CoachHomePage.jsx` recupera catálogo para elegir partida; múltiples consumidores de listGames | Oportunidad de reutilizar metadatos, caché y consultas específicas |
| DB-09 | `notificationService.js:181-195` polling de suscripción cada 15 s; roadmap de análisis profundo contempla Socket.IO | Potencial duplicación de polling; comprobar consumidores activos y disponibilidad real de canal push |
| DB-10 | No se ha medido tráfico real por endpoint ni configuración desplegada | No se puede afirmar causalidad cuantitativa ni ahorro real hasta instrumentar |

Los hallazgos son de lectura estática; no implican que todos los módulos estén desplegados o que la causa del incidente esté demostrada. Verificar también importación, generación de features, reportes, feedback, estadísticas, workers, procesos ML y otras aplicaciones que compartan el proyecto Neon.

## 3. Modelo de consumo y prioridades

Por pantalla abierta, dos GET cada 5 s = 1.440 requests/hora (sin contar carga inicial); 4 h/día × 30 días = 172.800 requests/mes. Solo el catálogo representa 720 GET/hora.

Ejemplo ilustrativo: 100 partidas × 3 KB transferidos por partida × 720 consultas/h × 2 h/día × 30 días ≈ 12,96 GB/mes decimales. No incluye jobs, notificaciones, TLS ni otros endpoints. El tamaño real por fila debe medirse; este ejemplo no es un pronóstico.

Con 500 partidas y páginas de 20, reducir de 500 a 20 filas implica 96% menos filas por consulta, no necesariamente 96% menos tráfico total. El mayor beneficio esperado surge de combinar eliminar polling, paginar y proyectar columnas.

## 4. Backlog priorizado

| ID | Prioridad | Tarea | Impacto esperado | Esfuerzo | Dependencias | Estado |
| --- | --- | --- | --- | --- | --- | --- |
| DB-10 | P0 | Baseline, instrumentación y presupuesto de tráfico | Alto | M | — | Todo |
| DB-01 | P0 | Eliminar polling permanente de catálogo; separar refresh de jobs | Muy alto | S | DB-10 | Todo |
| DB-04 | P0 | Conteo unread y listado paginado on demand | Alto | S/M | DB-10 | Todo |
| DB-05 | P0 | Resumen liviano de jobs y evitar eager load de PGN | Alto | M | DB-10 | Todo |
| DB-03 | P0 | Proyección SQL explícita de partidas | Muy alto | M | DB-10 | Todo |
| DB-02 | P0 | Paginación, filtros y ordenamiento del lado servidor | Muy alto | M | DB-03 | Todo |
| DB-06 | P0 | Separar liveness, readiness y diagnóstico | Alto en compute | S | DB-10 | Todo |
| DB-07 | P1 | Revisar y centralizar motores/pools por proceso | Medio | M | DB-10 | Todo |
| DB-08 | P1 | Caché de metadatos e invalidación | Alto | M | DB-01/02/03 | Todo |
| DB-09 | P1 | Eventos de jobs y notificaciones con fallback | Alto | M/L | DB-01/04/05 | Todo |

S/M/L son tamaños relativos, no estimaciones de plazo. Los identificadores son locales a esta spec; comprobar colisiones con el tracker canónico antes de incorporarlos.

## 5. Diseño y requisitos por tarea

### DB-10 — Instrumentación inicial

- Inventariar GET recurrentes, frecuencia, consultas por request, filas devueltas, latencias p50/p95 y tamaño de respuestas. Correlacionar por endpoint y ventana temporal; etiquetar consultas sin parámetros privados.
- Usar eventos SQLAlchemy before/after_cursor_execute para contar ejecuciones y tiempos. No asumir que cursor.rowcount representa siempre las filas de un SELECT; medir filas consumidas cuando sea viable.
- Usar pg_stat_statements (si está habilitado) para calls, rows y tiempos por queryid; no confundir sus estadísticas con bytes de egress. Evitar resetear estadísticas compartidas.
- Medir transferencia en métricas de Neon por ventanas comparables. Localmente usar captura/contadores de bytes del cliente o proxy de prueba aislado, y estimaciones de tamaños de columnas con pg_column_size como aproximación explícitamente etiquetada. El tamaño HTTP es métrica complementaria.
- Construir fixture sintético determinista de 100 y 500 partidas, PGN largos con comentarios/variantes, jobs históricos y activos, notificaciones y dos usuarios. Medir navegación, reposo de 10 min, análisis activo y completado.
- Emitir reporte baseline/after con commit, escenario, volumen, duración y diferencias. No generar carga artificial en Neon Free agotado; reproducir local y confirmar con tráfico normal cuando vuelva a estar disponible.

### DB-01 — Refresh orientado a cambios

Separar carga de catálogo de estado de jobs. Catálogo: montar, cambios de filtro/página/orden, refresh manual, importaciones, edición, eliminación, y finalización/cambio de estado relevante. Evitar invalidaciones duplicadas. Jobs: consultar únicamente activos (pending/running y estados reales equivalentes), o IDs conocidos; detener polling al pasar todos a estado terminal. Mantener descubrimiento de nuevos jobs de otras sesiones mediante evento o reconciliación explícita (foco, botón actualizar o política liviana documentada).

Usar un scheduler sin solapamiento (setTimeout tras respuesta o mecanismo equivalente), abortar requests obsoletos al desmontar/cambiar filtro, pausar en pestaña oculta cuando sea seguro y refrescar al recuperar visibilidad. Backoff con jitter ante errores; 401/403 deben detener polling y activar el flujo de autenticación existente. No crear loops si Neon está bloqueado. No eliminar actualizaciones de estado ni la opción de refresco manual.

### DB-03 — Proyección SQL del catálogo

Crear un read model/DTO de resumen que seleccione explícitamente campos necesarios de CoachGame, Games y estado del job. Tomar el contrato de _game_json como punto de partida; preservar títulos, descripción, fuente, ELO, ECO, ritmo, fechas, estado y metadatos necesarios. Examinar display_title_from_game/import_provenance y casos legacy de master_game_id antes de eliminar campos. Evitar fallback que acceda a PGN para cada fila; resolver datos legacy de forma controlada.

Preferir select de columnas o proyección explícita; load_only/defer con raiseload en pruebas es alternativa si no induce N+1. Eliminar join duplicado cuando corresponda y validar SELECT compilado/ejecutado. No cambiar globalmente lazy="joined" sin revisar consumidores (incluidos importación, worker y análisis).

Mantener GET detalle con PGN bajo demanda, exportación y análisis profundo funcionales. No cargar ply_annotations, decision_points ni JSON de evaluación en listados salvo un resumen explícitamente requerido.

### DB-02 — Paginación real

Reutilizar limit/offset existentes de GET /api/v1/module07/games. Proponer default=20, máximo=100, valores validados y orden estable con ID de desempate. Actualizar module07Service para conservar games, total, offset, limit, y migrar todos los consumidores de forma compatible (por ejemplo, helper paginado nuevo y adaptación explícita del helper legacy). No convertir silenciosamente una función de array a objeto.

Trasladar filtros y ordenamiento global al backend; verificar categorías personalizadas, selección masiva, filtros por fuente, ritmo, jugadores, apertura/ECO, resultado, fechas y estudios. No ofrecer resultados incompletos por filtrar solo una página. Para opciones de filtros, conteos globales y selección masiva usar endpoints/metadatos livianos o estrategia explícita; evitar descargar todo el catálogo. Exportación masiva bajo demanda, no como parte del refresh. Evaluar keyset más adelante si offset resulta costoso. Count total solo cuando aporte valor; medir costo.

### DB-04 — Notificaciones

Agregar endpoint de conteo unread real (COUNT con predicados equivalentes a la semántica actual; no reutilizar /unread como si devolviera un número sin adaptar contrato). En campana cerrada consultar solo conteo a intervalo de respaldo de 60 s o por evento; al abrir cargar últimas 20 con paginación, máximo 100. Enviar limit/offset efectivamente y aplicarlos en SQL. Tras marcar leída/eliminar, actualizar caché local o invalidar de forma selectiva. Evitar suscripciones duplicadas y polling oculto. Mantener orden y semántica de read/dismissed y aislamiento por usuario. Revisar índice compuesto user_id/read y created_at según EXPLAIN.

### DB-05 — Jobs livianos

Agregar listado resumido de jobs activos y/o consulta status por IDs, con campos id/status/progreso si existe/fechas/error resumido/game_ids. Obtener game_ids directamente de la relación/FK con proyección de columnas; no hidratar entidades Games ni PGN. Paginar historial independiente (por ejemplo 20, máximo 100). Preservar jobs fallidos, detalle y error completo donde haga falta. Evitar N+1; verificar 1–2 SELECTs por listado según diseño, sin contar autenticación u otras dependencias explicitadas. No cambiar el contrato del worker sin pruebas.

### DB-06 — Liveness y autosuspend

Implementar /health/live sin DB ni Ollama; /health/ready con chequeo acotado de DB (SQLAlchemy text("SELECT 1") si corresponde) y timeout; /health/deep diagnóstico restringido. Mantener /health compatible hasta revisar el contrato de Render/monitoring. Cerrar sesiones con context manager/finally incluso en excepción. Revisar la frecuencia y política de routing real antes de apuntar probes a live; readiness no debe ocultar fallas ni mantener la BD activa por chequeos continuos. Cambiar configuración de despliegue solo con aprobación. Verificar autosuspend con métrica Neon y ventana sin tráfico; conexiones abiertas por sí solas no demuestran cómputo activo.

### DB-07 — Pool y sesiones

Inventariar engines realmente usados por API/worker/scripts; centralizar factorías por proceso donde tenga sentido, sin mezclar procesos ni bases diferentes. Ajustar pool_size/max_overflow/timeout/recycle/pre_ping según concurrencia y comportamiento Neon; no asumir que pre_ping es gratuito. Evaluar URL pooled y compatibilidad con transacciones/estado de sesión. Garantizar cierre/rollback de sesiones y transacciones; no mantener transacción abierta durante cálculo Stockfish. Revisar commits y refresh dentro de loops del worker como optimización secundaria, manteniendo atomicidad y recuperación. Menos conexiones no equivale necesariamente a menos bytes.

### DB-08 — Caché

Empezar por caché cliente compartida y deduplicación de requests in-flight; reutilizar librería existente si aplica. Clave por usuario/tenant, filtros, orden, página y versión. TTL configurable (p.ej. 60 s para metadatos), invalidación selectiva tras mutaciones y finalización de jobs, limpieza al logout/cambio de cuenta. Evitar cachear resultados privados en proxies públicos. Si se usa ETag, verificar que no sea calculado después de descargar todo desde PostgreSQL: en ese caso ahorra HTTP pero no egress Neon. Caché in-process backend solo si aporta valor y con límite de memoria/TTL e invalidación segura entre instancias. No introducir Redis inicialmente.

### DB-09 — Eventos

Verificar infraestructura Socket.IO real y aprovecharla si está disponible. Emitir eventos pequeños tras commit (job status changed, game updated, notification created/read) a canal autenticado por usuario. Incluir ID/version/timestamp, no payloads de PGN. Deduplicar, reconectar, reconciliar una vez al volver y usar polling liviano limitado como fallback, nunca simultáneo sin necesidad. No confiar en entrega exactamente una vez. Si el canal aún no está operativo, mantener esta tarea P1 y no bloquear el hotfix.

## 6. Criterios de aceptación y pruebas

| ID | Criterio verificable | Evidencia requerida |
| --- | --- | --- |
| AC-01 | Pantalla Partidas/Jobs en reposo visible 10 min, sin mutaciones ni jobs activos: cero GET periódicos de catálogo tras carga inicial; no polling de jobs históricos | Fake timers y trazas HTTP/SQL |
| AC-02 | Con job activo, solo se recuperan estados livianos; transición terminal invalida catálogo una vez, sin requests concurrentes duplicados | Test UI + integración, también reconexión |
| AC-03 | Página por defecto 20, máximo 100, orden estable, filtros globales, total correcto y navegación entre páginas; sin pérdida de selección ni acciones bulk | Tests API/UI sobre 500 filas |
| AC-04 | SQL ejecutado para listados de partidas/jobs no selecciona Games.pgn ni payloads de plies; sin N+1 al serializar | Captura SQL e inspección de columnas |
| AC-05 | Campana cerrada no descarga historial; unread count exacto; campana abierta máximo 20 por defecto; marca/borra y actualiza badge | Tests UI y API |
| AC-06 | /health/live hace cero accesos SQL y cero llamadas Ollama; ready refleja disponibilidad real, libera sesión y maneja timeout/error | Tests de liveness/readiness, prueba de despliegue autorizada |
| AC-07 | Catálogo, filtros, importación Lichess/Chess.com/PGN, edición, exportación, análisis profundo, tutor, anotaciones y notificaciones conservan comportamiento | Suite existente + regresión E2E dirigida |
| AC-08 | Aislamiento: dos usuarios no reciben resultados, caché ni eventos del otro; logout limpia estado; 401/403 detienen retries | Tests de seguridad/aislamiento |
| AC-09 | Reducción objetivo >=90% de bytes PostgreSQL→API en escenario comparable de listado idle (incluyendo carga inicial en ambas variantes) y reducción documentada de queries/filas; no contabilizar HTTP como egress Neon | Reporte baseline/after reproducible; si no se alcanza, documentar causa |
| AC-10 | Objetivo operativo total <3 GB/mes de egress, dejando margen frente a cuota Free reportada de 5 GB; confirmar en Neon con uso real representativo | Métricas Neon, ventana y extrapolación explícitas; no garantía ni condición de cierre del PR local |
| AC-11 | Prueba de autosuspend tras inactividad real según configuración vigente; sin regressiones de recuperación tras cold start | Métricas Neon y logs anonimizados; requiere despliegue autorizado |
| AC-12 | Sin migraciones destructivas, cambios de precio/plan ni nuevas dependencias de infraestructura; cambios reversibles | Review, plan de rollback y CI |

Pruebas adicionales: errores 429/5xx, pérdida de red, pestaña oculta, dos pestañas, cambios rápidos de filtro, requests cancelados, job creado desde otra sesión, reimportación, borrado del último elemento de una página, datos legacy y catálogo vacío. Verificar que las pruebas no se conecten accidentalmente a Neon producción. Usar SQLite solo para lógica portable; comprobar SQL/joins/índices relevantes en PostgreSQL local.

## 7. Secuencia de entrega y rollback

1. **PR A:** DB-10; baseline y tests de regresión que demuestren los problemas.
2. **PR B (hotfix):** DB-01 + DB-04; eliminar solicitudes repetidas y limitar notificaciones; validar UX.
3. **PR C:** DB-03 + DB-05; proyecciones livianas y pruebas de SQL.
4. **PR D:** DB-02; paginación servidor y migración de consumidores; pruebas de filtros/bulk.
5. **PR E:** DB-06; endpoints y plan de migración de probes; cambio de infraestructura separado y autorizado.
6. **PR F:** DB-07/08; ajustar pool/caché con mediciones.
7. **PR G:** DB-09; eventos si la infraestructura lo permite.

DB-06 puede adelantarse de forma independiente. Usar cambios aditivos de API o flags temporales si son necesarios para compatibilidad; revertir el PR que introduce la regresión y restaurar configuración de probes anterior si corresponde. No activar simultáneamente polling antiguo y nuevo. Registrar decisiones sobre contracts, índices, costos y dependencias. No hacer merge automático.

## 8. Definition of Done por PR

- Actualizar estado de las tareas implementadas y enlazar pruebas/evidencia.
- Incluir listado de archivos modificados, contratos afectados, métricas comparables y limitaciones.
- CI y tests específicos verdes; seguridad, paginación, consistencia y rendimiento verificados.
- Identificar riesgos, cambios fuera de alcance y rollback; ningún secreto ni dato privado en diff.
- Documentar métricas pendientes de producción como pendientes, no como cumplidas.

## 9. Decisión de arquitectura y control económico

Mantener React + FastAPI + SQLAlchemy + Neon. Evitar migrar o agregar Redis antes de medir beneficios del hotfix. Las alertas de facturación no equivalen a un hard cap monetario; las cuotas de recursos son independientes. Revisar el plan y sus límites oficiales al momento de operar. Esta spec no autoriza pasar a un plan de pago ni modificar cuotas. Si la base está suspendida, usar PostgreSQL local para implementar y verificar; el acceso a producción y las mediciones reales son dependencias externas.

En el primer informe de Cursor incluir: baseline, SQL/consumidores confirmados, tareas sugeridas para el primer PR, riesgos de compatibilidad, pruebas a ejecutar y métricas que faltan. No atribuir los 5 GB a un endpoint específico hasta contar con evidencia.
