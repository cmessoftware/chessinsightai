# MENT-FEAT-05 · Piloto de curación docente para Cursos

**Estado:** propuesta para Cursor. **Pregunta:** ¿la posición amerita parar y calcular para un jugador del nivel objetivo, antes de conocer qué jugó o cómo terminó? No equivale a «la jugada real fue un error» ni a «hay una única táctica».

## Prompt de implementación

> Revisá el main actual y el roadmap activo de Mental 1600 antes de proponer cambios. Reutilizá la revisión humana que conserva notas anteriores y el ejercicio que oculta la jugada, la evaluación y el motor ([PR #308](https://github.com/cmessoftware/chessinsightai/pull/308)). Localizá las rutas, modelos, permisos y pruebas correspondientes, y el formato existente de review packs Golden. Mostrá qué parte del piloto es manual y qué brecha real justifica código. Para el primer lote no crees otro formulario, tabla, rol, agente ni pantalla. No ajustes reglas ni umbrales a partir del lote piloto. Si hace falta automatizar una brecha repetida, proponé el cambio mínimo y sus pruebas, sin implementarlo hasta que se acuerde el alcance.

## 1. Primera clase: validación sin pedirle al docente que use la beta

Acordar de antemano un bloque de 15–20 minutos dentro de la clase particular, sin contratar ni comprometer pagos desde el sistema. Compartí el tablero desde tu sesión, o usá un visor sin motor o una ficha offline. El docente no necesita cuenta. Guardá la clave de revelación por separado.

| Ficha | Selección sugerida | Qué contrasta |
|---|---|---|
| A | Una posición aparentemente tranquila de una rapid propia terminada | Control negativo **candidato**, no una etiqueta dada por buena. |
| B | Una decisión con varias jugadas razonables en una daily propia terminada | Planes y candidatas. No mezclar sus resultados con rapid. |
| C | Una decisión de ruptura, defensa o profilaxis de una rapid propia terminada | Si la app explica por qué conviene detenerse aunque la jugada real sea defendible. |

Antes de mostrar el motor, preguntá: «¿Pararías a calcular? ¿Qué señal concreta ves? ¿Qué dos jugadas considerarías, si hay dos razonables, y cuál es la respuesta rival más exigente? ¿Cómo se lo explicarías al alumno?». Indicá el nivel objetivo (por ejemplo, 1500–1800) y un contexto de reloj coherente. Si usás 15+10 como escenario hipotético en una daily, guardalo por separado del ritmo real. No muestres etiquetas, candidatas sugeridas, reloj real, jugada jugada, resultado ni nombres antes de registrar la primera respuesta.

Después, revelá en orden: continuación real y razonamiento del jugador; diagnóstico de ChessDash; evidencia del motor si está disponible. Preguntá qué cambiaría en la explicación. Conservá el juicio inicial incluso si cambia con la evidencia. Priorizá obtener consentimiento para conservar las notas; no publiques partidas privadas, nombres, grabaciones ni comentarios identificables sin permiso. Usá solo partidas completadas y ejemplos de maestro con procedencia y permiso de uso apropiados.

## 2. Corpus inicial

- **Clase 1:** 3 fichas en 15–20 minutos; es una prueba de logística y de calidad de captura, no de precisión estadística.
- **Siguiente lote:** 12–18 posiciones para cubrir decisiones tácticas, estratégicas, profilácticas/defensivas y tranquilas; incluir casos en que la app dijo «parar» y casos en que no lo dijo. Propuesta inicial: aproximadamente dos tercios propias, un tercio de maestros; las propias revelan el proceso real del público, las de maestros son contraste, no sustituto. Etiquetá origen, ritmo y nivel por separado. Cubrí ambos colores y distintas fases cuando haya material.
- Separá desarrollo y evaluación **por partida completa**; une transposiciones y posiciones casi idénticas en el mismo grupo; congelá el lote de evaluación y la versión de reglas antes de ajustar nada. No uses su etiqueta como entrada del sistema. Un maestro o un número del motor no reemplazan el veredicto pedagógico del revisor.

## 3. Contrato de revisión

- **Identidad:** ID opaco, referencia interna a partida y ply, FEN completo, bando al turno, orientación, familia de fuente y ritmo real/contexto propuesto; fecha, revisor seudonimizado y versión de reglas.
- **Juicio ciego:** parar `sí/no/dudoso`, señal concreta, categoría pedagógica, candidatas SAN legales (sin forzar cantidad), mejor réplica rival si corresponde, nivel y explicación breve.
- **Evidencia posterior:** jugada real y reflexión del jugador, revisión ChessDash original separada, candidatas y evaluaciones con origen, versión del motor, profundidad o presupuesto, POV y tipo de puntaje (cp o mate). Ausencia significa «sin dato», no 0. No compares puntajes con POV/profundidad incompatibles. Guardá el diagnóstico original aunque el docente lo corrija.
- **Curación:** decisión `aprobar/corregir/rechazar/pendiente`, motivo, minutos, acuerdo/desacuerdo; registrar las revisiones como entradas nuevas. `Dudoso` no se fuerza a positivo ni negativo. Separá el juicio de criticidad de la aprobación editorial para Cursos.

Si la app no está disponible, registrá primero la ficha ciega local y después volcá ambos momentos al formulario existente, conservando IDs y marcas de tiempo. La migración citada en #308 no se presume aplicada en producción: verificar persistencia con una ficha de prueba en entorno autorizado. No desplegar ni migrar producción como parte del piloto.

## 4. Backlog y criterios de aceptación

| Paso | Entrega | Criterio de aceptación |
|---|---|---|
| P0 · Inventario | Mapear nota, recorrido ciego, review pack y permisos existentes. | Rutas y pruebas localizadas; se explicita qué se reutiliza y qué falta, sin duplicar interfaces. |
| P0 · Preparar fichas | Tres tableros y hojas ciega/revelación. | FEN coincide con la posición del PGN, turno y orientación correctos, SAN reproducible; cada pantalla ciega oculta resultado, movimiento y motor. |
| P0 · Ejecutar clase | Tres revisiones o justificación de cada faltante; medir tiempo y fricción. | Se puede terminar sin login docente; hay una primera opinión fechada y legible por ficha; verificar que una segunda nota no sobrescribe la primera. |
| P1 · Contrastar | Tabla caso por caso: acuerdo, falsa alarma, omisión o dudoso, y corrección pedagógica. | Se reportan denominadores y cobertura, dudosos aparte; no se declara causalidad ni calidad del modelo con n=3. Si hay segundo docente, revisar una submuestra independiente y reportar desacuerdos. |
| P1 · Publicar lote | Exportar casos candidatos a Golden según el flujo existente y publicar solo ejercicios aprobados en Cursos. | Ninguna ficha dudosa o rechazada aparece como ejemplo aprobado; no hay fuga por partida o transposición; autorización y procedencia verificadas. |
| P2 · Automatizar si vale la pena | Proponer automatización del cuello medido (p. ej., exportar fichas ciegas). | Justificar con tiempo por ficha y fallos observados; conservar revisión humana final, pruebas de permisos y separación entre fase ciega y revelación. |

**Decisión tras la primera clase:** continuar si el flujo permite obtener al menos 2 fichas completas de 3, sin revelar respuestas antes de tiempo y dentro del bloque acordado. Si no, simplificar la captura antes de agregar software. Con el siguiente lote, informar minutos por ficha, distribución por tipo/ritmo, correcciones recurrentes y discrepancias entre app y docente. No recomendar calibrar o entrenar hasta disponer de ejemplos suficientes y una evaluación separada.
