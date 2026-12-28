# ChessDash — Especificación Técnica del Pipeline Generator → Critic → HITL

**Versión:** 0.1  
**Estado:** Borrador para revisión técnica  
**Proyecto:** ChessDash / ChessInsightAI  

---

## 1. Objetivo

Construir un pipeline de análisis pedagógico de ajedrez en el cual:

- El cálculo ajedrecístico se realiza mediante Stockfish.
- La extracción de hechos y su verificación se realizan mediante python-chess y código determinista.
- El LLM transforma hechos verificados en explicaciones pedagógicas.
- Las afirmaciones generadas se vinculan con evidencias verificables.
- El HITL (Human-in-the-Loop) permite supervisar, corregir y mejorar progresivamente las explicaciones.
- Las compuertas duras y la priorización permiten controlar el costo de la revisión humana.

### Principio arquitectónico

Validar la legalidad de una jugada no equivale a validar la causalidad ajedrecística de una explicación.

Por lo tanto, el pipeline debe evolucionar desde la generación y verificación de texto libre hacia la generación y verificación de afirmaciones respaldadas por evidencias.

---

## 2. Arquitectura del pipeline

```mermaid
flowchart TD
    A[PGN / FEN] --> B[Stockfish + python-chess]
    B --> C[Extractor determinista]
    C --> D[Features + Facts + Evidence]
    D --> E[Generator LLM]
    R[RAG estructurado] --> E
    E --> F[Critic determinista]
    F --> G{Hard gates OK?}
    G -->|No| H{Retry disponible?}
    H -->|Si| E
    H -->|No| I[Cola tecnica]
    G -->|Si| J[Critic pedagogico]
    J --> K[Motor de priorizacion]
    K --> L{Cumple criterios de publicacion?}
    L -->|Si| M[Publicacion automatica]
    L -->|No| N[Cola HITL]
    M -->|Muestreo de control| N
    N --> O[Revision humana]
    O --> P[Revalidacion determinista]
    P --> Q[Corpus validado]
    Q --> R
    Q --> S[Golden Dataset]
    S --> T[Calibracion de Critics]
```

---

## 3. Responsabilidades de los componentes

| Componente | Responsabilidad |
|---|---|
| Stockfish | Cálculo de variantes y evaluación |
| python-chess | Legalidad y reconstrucción de posiciones |
| Extractor | Transformación de posiciones en hechos verificables |
| RAG | Recuperación de conocimiento y ejemplos pedagógicos |
| Generator | Generación de afirmaciones y explicaciones |
| Critic determinista | Validación factual y estructural |
| Critic pedagógico | Evaluación de calidad didáctica |
| Priority Engine | Selección y ordenamiento de revisiones |
| HITL | Supervisión, corrección y validación humana |
| Memory | Persistencia y recuperación de conocimiento validado |

---

## 4. Extractor determinista

### 4.1. Responsabilidades

Generar información estructurada antes y después de la jugada:

- Posición.
- Balance material.
- Evaluación.
- Movilidad.
- Piezas atacadas.
- Piezas defendidas.
- Piezas indefensas.
- Seguridad del rey.
- Estructura de peones.
- Control de casillas.
- Amenazas verificables.
- Motivos tácticos.
- Variantes principales.
- Jugadas candidatas.
- Cambio de evaluación.
- Criticidad previa.
- Severidad posterior.

### 4.2. Clasificación de información

| Categoría | Ejemplo | Fuente |
|---|---|---|
| Hecho objetivo | Caballo blanco en f3 | python-chess |
| Evidencia de cálculo | Una variante conduce a pérdida material | Stockfish + python-chess |
| Interpretación estratégica | El caballo cumple una función defensiva crítica | Detector de patrones o inferencia pedagógica |

Las interpretaciones estratégicas no deben presentarse como hechos deterministas cuando no puedan verificarse.

### 4.3. Restricciones

- Prohibido utilizar exclusivamente FEN o PGN crudo como entrada del Generator para que deduzca hechos tácticos.
- El FEN puede utilizarse como referencia complementaria.
- Las variantes utilizadas como evidencia deben poder reconstruirse desde su posición de origen.
- La información extraída debe identificar si corresponde a la posición anterior, posterior o a una variante.
- La evaluación debe utilizar una perspectiva explícita.
- Deben distinguirse evaluaciones en centipeones y evaluaciones de mate.
- La ausencia de un motivo detectado no implica necesariamente que dicho motivo no exista.

---

## 5. Contrato features_json

Ejemplo ilustrativo:

```json
{
  "schema_version": "1.0",
  "position_id": "pos_001",
  "side_to_move": "white",
  "played_move": {
    "uci": "f3g5",
    "san": "Ng5"
  },
  "evaluation": {
    "perspective": "white",
    "before_cp": 35,
    "after_cp": -180,
    "loss_cp": 215
  },
  "analysis": {
    "engine": "Stockfish",
    "engine_version": null,
    "depth": 22,
    "multipv": 3,
    "nodes": null,
    "threads": null,
    "extractor_version": "1.0"
  },
  "facts": [
    {
      "id": "F01",
      "type": "piece_location",
      "piece": "white_knight",
      "square": "f3",
      "position": "before"
    },
    {
      "id": "F02",
      "type": "piece_defends_square",
      "piece": "white_knight",
      "from": "f3",
      "to": "h2",
      "position": "before"
    }
  ],
  "motifs_detected": [],
  "pawn_structure_tags": [],
  "candidate_moves": [],
  "principal_variations": [],
  "criticality": {
    "pre_move_score": 0.81,
    "post_move_severity": "major_error"
  }
}
```

Los valores son ilustrativos y no corresponden a una posición analizada.

### 5.1. Versionado y reproducibilidad

Persistir:

- Versión del esquema.
- Versión de Stockfish.
- Parámetros de búsqueda.
- Profundidad.
- Presupuesto de nodos.
- MultiPV.
- Threads.
- Versión del extractor.
- Fecha de procesamiento.

No debe asumirse reproducibilidad exacta entre ejecuciones de Stockfish con diferentes configuraciones.

---

## 6. Criticidad previa y severidad posterior

Mantener la separación conceptual existente en ChessDash.

### 6.1. Criticidad previa

Representa la necesidad de detenerse y calcular antes de tomar una decisión.

Factores potenciales:

- Amenazas.
- Complejidad táctica.
- Cambios relevantes en la posición.
- Irreversibilidad.
- Cantidad y calidad de jugadas candidatas.
- Diferencia de evaluación entre candidatas.
- Riesgo de una decisión impulsiva.

### 6.2. Severidad posterior

Representa las consecuencias de la decisión efectivamente tomada.

Factores:

- Pérdida de evaluación.
- Pérdida material.
- Amenazas de mate.
- Deterioro posicional.
- Pérdida de oportunidades tácticas.
- Concesiones estratégicas.

Esta distinción es especialmente importante para la integración con los módulos 07 y 08 de ChessDash.

Una posición puede ser altamente crítica aunque el jugador haya encontrado la mejor jugada.

---

## 7. Generator LLM

### 7.1. Responsabilidades

Recibir:

- features_json.
- Evidencias de cálculo.
- Contexto RAG opcional.
- Nivel Elo objetivo.
- Objetivo pedagógico.
- Perfil del jugador, cuando corresponda.

Generar:

- Afirmaciones estructuradas.
- Referencias a las evidencias utilizadas.
- Explicación pedagógica.
- Objetivo de aprendizaje.

### 7.2. Contrato de salida

```json
{
  "schema_version": "1.0",
  "position_id": "pos_001",
  "claims": [
    {
      "id": "C01",
      "type": "defensive_function",
      "statement": "El caballo defendía h2.",
      "evidence_ids": ["F01", "F02"]
    }
  ],
  "explanation": "El caballo de f3 defendía h2.",
  "learning_objective": "Identificar funciones defensivas"
}
```

### 7.3. Restricciones

- No inventar jugadas.
- No inventar amenazas.
- No inventar relaciones entre piezas.
- No contradecir las evaluaciones proporcionadas.
- No introducir afirmaciones factuales sin respaldo.
- Evitar explicaciones genéricas.
- Adaptar el nivel de profundidad al Elo objetivo.
- Diferenciar hechos, hipótesis e interpretaciones.
- Evitar presentar inferencias causales no verificadas como certezas.

### 7.4. Riesgo de causalidad incorrecta

El principal riesgo del Generator no consiste exclusivamente en inventar jugadas ilegales.

También puede producir explicaciones incorrectas utilizando hechos individualmente verdaderos.

Ejemplo:

- El rey está expuesto.
- Existe una columna abierta.
- Se pierde material.

Estos tres hechos no demuestran necesariamente que la pérdida material sea consecuencia de la exposición del rey o de la columna abierta.

La relación entre evidencia y conclusión debe poder revisarse.

Referenciar una evidencia existente no garantiza por sí solo que la conclusión esté respaldada.

---

## 8. Critic determinista

### 8.1. Compuertas duras

| ID | Validación | Acción ante fallo |
|---|---|---|
| G01 | Esquema JSON válido | Regenerar |
| G02 | Jugadas legales desde su contexto | Regenerar |
| G03 | Piezas y casillas correctas | Regenerar |
| G04 | Balance material correcto | Regenerar |
| G05 | Perspectiva y signo de evaluación correctos | Regenerar |
| G06 | Variantes reconstruibles | Regenerar |
| G07 | Referencias a evidencias existentes | Regenerar |
| G08 | Compatibilidad factual entre afirmaciones y evidencias | Regenerar |

### 8.2. Validación semántica determinista

Para implementar G08, utilizar inicialmente un conjunto de tipos de afirmaciones verificables mediante código.

Ejemplos:

- piece_location.
- piece_attacks_square.
- piece_defends_square.
- material_loss.
- legal_move.
- check.
- checkmate.
- discovered_attack.
- fork.

La implementación de cada tipo deberá definir:

- Predicado.
- Parámetros requeridos.
- Contexto posicional.
- Evidencias necesarias.
- Función de validación.

Las afirmaciones que no puedan verificarse determinísticamente deberán identificarse como interpretaciones y derivarse al control pedagógico o humano.

### 8.3. Política de regeneración

```text
Primera generación
    |
    +-- Validación exitosa -> Critic pedagógico
    |
    +-- Validación fallida -> Regeneración con errores estructurados
                                  |
                                  +-- Validación exitosa -> Critic pedagógico
                                  |
                                  +-- Validación fallida -> Cola técnica
```

Máximo inicial:

```text
MAX_GENERATOR_RETRIES = 1
```

El límite deberá ser configurable.

### 8.4. Contrato de errores

```json
{
  "status": "rejected",
  "failed_gates": [
    {
      "gate_id": "G03",
      "claim_id": "C01",
      "error_code": "INCORRECT_PIECE_LOCATION",
      "retryable": true,
      "message": "La pieza indicada no ocupa la casilla referenciada."
    }
  ]
}
```

No enviar errores deterministas recurrentes a la cola de coaching HITL.

Deben ingresar a una cola técnica independiente para su diagnóstico.

---

## 9. Critic pedagógico

### 9.1. Objetivo

Evaluar la calidad de la explicación desde una perspectiva pedagógica.

Debe recibir:

- Explicación generada.
- Afirmaciones estructuradas.
- Evidencias originales.
- Nivel Elo objetivo.
- Objetivo pedagógico.

No debe recibir únicamente el texto del Generator.

### 9.2. Criterios de evaluación

| Criterio | Descripción |
|---|---|
| Specificity | Referencias concretas a la posición |
| Clarity | Claridad de la explicación |
| Pedagogical Value | Utilidad para el aprendizaje |
| Evidence Alignment | Correspondencia con evidencias |
| Elo Appropriateness | Adecuación al nivel del jugador |
| Causal Risk | Riesgo de interpretación causal incorrecta |
| Clichés | Presencia de lugares comunes sin contenido |

### 9.3. Contrato JSON

```json
{
  "schema_version": "1.0",
  "specificity": 0.90,
  "clarity": 0.85,
  "pedagogical_value": 0.75,
  "evidence_alignment": 0.95,
  "elo_appropriateness": 0.80,
  "causal_risk": 0.35,
  "cliches_detected": [],
  "issues": [],
  "recommended_action": "human_review"
}
```

### 9.4. Consideraciones

Las puntuaciones del Critic pedagógico son estimaciones.

No deben interpretarse como probabilidades objetivas de corrección hasta que hayan sido calibradas contra revisiones humanas.

Evitar el sesgo de utilizar un mismo modelo como Generator y Critic sin controles adicionales.

La decisión de publicación debe pertenecer al orquestador, no exclusivamente al LLM.

---

## 10. Motor de priorización HITL

### 10.1. Objetivo

Maximizar el valor de cada revisión humana y evitar que el crecimiento del número de posiciones analizadas produzca un crecimiento lineal del trabajo de supervisión.

No todas las explicaciones que superan las compuertas duras requieren revisión manual.

### 10.2. Variables iniciales

| Variable | Significado | Peso |
|---|---|---:|
| C | Criticidad de la posición | 0.25 |
| R | Riesgo de interpretación incorrecta | 0.25 |
| V | Valor pedagógico | 0.20 |
| D | Desacuerdo entre evaluadores | 0.15 |
| N | Novedad respecto del corpus validado | 0.15 |

Todas las variables deben normalizarse entre 0 y 1.

### 10.3. Fórmula inicial

```text
priority_score =
    0.25 * criticality
  + 0.25 * interpretation_risk
  + 0.20 * pedagogical_value
  + 0.15 * evaluator_disagreement
  + 0.15 * novelty
```

### 10.4. Umbrales iniciales

| Priority Score | Acción |
|---|---|
| >= 0.70 | Revisión humana prioritaria |
| >= 0.45 y < 0.70 | Revisión según presupuesto disponible |
| < 0.45 | Publicación automática elegible |

Estos umbrales solo se aplican cuando:

- Se superaron todas las compuertas duras.
- Se cumplen los mínimos de calidad pedagógica.
- No existe una condición de revisión obligatoria.

Una explicación de baja prioridad no es necesariamente una explicación correcta.

La calidad mínima exigida y la prioridad de revisión deben ser decisiones independientes.

### 10.5. Condiciones de revisión obligatoria

En determinados casos, la revisión humana debe prevalecer sobre el priority_score.

Ejemplos:

- Interpretación causal no verificable y relevante.
- Explicación destinada a contenido del curso oficial.
- Contradicciones pedagógicas significativas.
- Nuevas categorías de patrones.
- Casos seleccionados para el Golden Dataset.

### 10.6. Muestreo de control

Seleccionar aleatoriamente entre el 5% y el 10% de las explicaciones elegibles para publicación automática.

Objetivos:

- Detectar falsos negativos del Critic.
- Estimar la tasa real de errores.
- Identificar sesgos.
- Calibrar los umbrales de revisión.
- Construir ejemplos negativos.

El muestreo deberá ser configurable.

Los pesos y umbrales indicados constituyen hipótesis iniciales de diseño y requieren validación experimental.

---

## 11. Cola de revisión HITL

### 11.1. Tabla hitl_review_queue

Campos propuestos:

| Campo | Descripción |
|---|---|
| id | Identificador |
| position_id | Posición analizada |
| analysis_id | Ejecución de análisis |
| explanation_id | Explicación generada |
| priority_score | Prioridad |
| priority_components | Componentes de la prioridad |
| review_reason | Motivo de ingreso |
| status | Estado de revisión |
| assigned_reviewer_id | Revisor asignado |
| created_at | Fecha de creación |
| reviewed_at | Fecha de revisión |
| features_version | Versión de features |
| generator_version | Versión del Generator |
| critic_version | Versión del Critic |

Ordenamiento:

```sql
ORDER BY priority_score DESC, created_at ASC
```

Considerar mecanismos de antigüedad para evitar que posiciones de menor prioridad permanezcan indefinidamente en la cola.

### 11.2. Estados

```text
PENDING
ASSIGNED
IN_REVIEW
APPROVED
APPROVED_WITH_EDITS
REJECTED_FACTUAL
REJECTED_PEDAGOGICAL
UNCERTAIN
EXPIRED
```

### 11.3. Resultados

| Resultado | Tratamiento |
|---|---|
| APPROVED | Incorporar al corpus validado |
| APPROVED_WITH_EDITS | Incorporar corrección y explicación aprobada |
| REJECTED_FACTUAL | Analizar extractor, Generator y validadores |
| REJECTED_PEDAGOGICAL | Incorporar como ejemplo negativo |
| UNCERTAIN | Derivar a revisión especializada |

---

## 12. Interfaz de revisión humana

La interfaz debe presentar:

- Tablero en la posición anterior.
- Posición posterior a la jugada.
- Jugada realizada.
- Jugadas candidatas.
- Variantes principales.
- Evaluación antes y después.
- Features relevantes.
- Explicación generada.
- Afirmaciones y evidencias asociadas.
- Evaluación del Critic.
- Motivos de ingreso a la cola HITL.

Acciones disponibles:

- Aprobar.
- Aprobar con modificaciones.
- Rechazar por error factual.
- Rechazar por error pedagógico.
- Marcar como caso incierto.
- Marcar como candidato al Golden Dataset.

Toda modificación humana debe volver a pasar por las compuertas deterministas antes de incorporarse al corpus validado.

---

## 13. RAG estructurado

### 13.1. Objetivo

Recuperar conocimiento pedagógico y ejemplos previamente aprobados para incrementar la especificidad y consistencia de las explicaciones.

### 13.2. Fuentes

- Libros de ajedrez.
- Partidas comentadas.
- Artículos especializados.
- Explicaciones aprobadas por HITL.
- Golden Dataset.
- Casos históricos de correcciones.

### 13.3. Estrategias de recuperación

| Estrategia | Objetivo |
|---|---|
| Hash de posición | Recuperar posiciones equivalentes |
| Pawn structure tags | Recuperar estructuras similares |
| Motifs detected | Recuperar motivos tácticos |
| Relaciones entre piezas | Recuperar analogías estratégicas |
| Learning objective | Recuperar explicaciones pedagógicas similares |
| Target Elo | Recuperar ejemplos adecuados al nivel |

### 13.4. Normalización posicional

La identificación de posiciones debe considerar:

- Distribución de piezas.
- Turno.
- Derechos de enroque.
- Información relevante de captura al paso.

Si se utiliza FEN sin contadores o hash Zobrist, conservar por separado la información histórica necesaria para evaluar las reglas de tablas y repetición.

### 13.5. Restricciones

Los ejemplos recuperados mediante similitud constituyen contexto pedagógico.

No son evidencia automática de que un motivo táctico o estratégico exista en la posición actual.

Registrar:

- Identificador de la fuente.
- Fragmento recuperado.
- Tipo de recuperación.
- Versión del corpus.
- Score de similitud.

### 13.6. Dynamic Few-Shot

Incorporar en el prompt ejemplos previamente aprobados que sean relevantes para:

- La estructura de peones.
- Los motivos existentes.
- El objetivo pedagógico.
- El nivel Elo objetivo.

La recuperación de ejemplos debe evitar reproducir errores históricos no corregidos.

---

## 14. HITL como mecanismo de aprendizaje

El HITL debe funcionar como un sistema de construcción progresiva de conocimiento pedagógico propio.

### 14.1. Registro de aprendizaje

Persistir:

```text
Posición
    + Features deterministas
    + Evidencias
    + Explicación original
    + Evaluación del Critic
    + Corrección humana
    + Motivo de la corrección
    + Explicación aprobada
    + Versión de los componentes
```

### 14.2. Destinos del conocimiento

- Corpus RAG.
- Golden Dataset.
- Ejemplos few-shot.
- Casos negativos para el Generator.
- Casos negativos para el Critic.
- Casos de regresión.
- Dataset para futuros modelos ML.

### 14.3. Beneficio estratégico

El dataset de explicaciones verificadas y corregidas por entrenadores constituye un activo diferencial de ChessDash.

El objetivo no es únicamente mejorar la explicación actual, sino reducir progresivamente la necesidad de supervisión humana sin deteriorar la calidad.

---

## 15. Integración con Planner–Executor–Critic–Memory

| Componente | Función |
|---|---|
| Planner | Seleccionar objetivos pedagógicos y posiciones |
| Executor | Ejecutar Stockfish, extractores y Generator |
| Critic | Validación determinista y pedagógica |
| Memory | Almacenar y recuperar conocimiento |
| HITL | Supervisar, corregir y aportar conocimiento |

No es necesario incorporar inicialmente un framework multiagente.

El MVP puede implementarse mediante una máquina de estados, workers asíncronos y persistencia en PostgreSQL, reutilizando la arquitectura existente cuando resulte compatible.

---

## 16. Máquina de estados del pipeline

```mermaid
stateDiagram-v2
    [*] --> PENDING
    PENDING --> EXTRACTING
    EXTRACTING --> GENERATING
    GENERATING --> FACTUAL_VALIDATION
    FACTUAL_VALIDATION --> GENERATING: Retry
    FACTUAL_VALIDATION --> TECHNICAL_FAILED: Max retries
    FACTUAL_VALIDATION --> PEDAGOGICAL_VALIDATION: Accepted
    PEDAGOGICAL_VALIDATION --> PRIORITIZING
    PRIORITIZING --> AUTO_APPROVED
    PRIORITIZING --> HUMAN_REVIEW_PENDING
    AUTO_APPROVED --> PUBLISHED
    HUMAN_REVIEW_PENDING --> HUMAN_REVIEW
    HUMAN_REVIEW --> REVALIDATING: Approved or edited
    HUMAN_REVIEW --> REJECTED
    REVALIDATING --> HUMAN_REVIEW: Validation failed
    REVALIDATING --> VERIFIED
    VERIFIED --> PUBLISHED
    VERIFIED --> KNOWLEDGE_PERSISTED
```

Cada transición debe registrar:

- Estado anterior.
- Estado siguiente.
- Fecha.
- Motivo.
- Versión del componente.
- Identificador de ejecución.
- Información de error, si corresponde.

Los workers deben ser idempotentes para evitar duplicación de explicaciones o revisiones ante reintentos.

---

## 17. Métricas y observabilidad

### 17.1. Calidad factual

- Tasa de afirmaciones incorrectas.
- Tasa de variantes ilegales.
- Tasa de evidencias inexistentes.
- Tasa de regeneración.
- Distribución de fallos por hard gate.

### 17.2. Calidad pedagógica

- Especificidad promedio.
- Claridad promedio.
- Adecuación al Elo.
- Tasa de clichés.
- Riesgo causal.
- Porcentaje de explicaciones aprobadas sin modificaciones.

### 17.3. Eficiencia HITL

- Cantidad de revisiones pendientes.
- Tiempo promedio de revisión.
- Tiempo promedio de espera.
- Porcentaje de explicaciones revisadas.
- Porcentaje de explicaciones corregidas.
- Porcentaje de rechazos.
- Costo por explicación validada.

### 17.4. Calidad de publicación automática

- Tasa de errores detectados por muestreo.
- Falsos negativos del Critic.
- Concordancia entre Critic y entrenador humano.
- Precisión de la decisión de publicación.
- Cobertura de publicación automática.

### 17.5. Evolución del conocimiento

- Cantidad de ejemplos aprobados.
- Cantidad de nuevos motivos incorporados.
- Tasa de reutilización del corpus.
- Mejora de la aprobación en primera generación.
- Evolución de la necesidad de revisión humana.

---

## 18. Golden Dataset

El Golden Dataset debe incluir casos representativos de:

- Explicaciones correctas.
- Explicaciones factualmente incorrectas.
- Explicaciones genéricas.
- Interpretaciones causales incorrectas.
- Motivos tácticos.
- Motivos estratégicos.
- Posiciones críticas.
- Errores impulsivos.
- Explicaciones adaptadas a diferentes niveles Elo.

Uso:

- Pruebas de regresión.
- Evaluación del Generator.
- Evaluación del Critic.
- Calibración de umbrales.
- Comparación entre modelos LLM.
- Comparación entre versiones de prompts.

Separar los conjuntos utilizados para recuperación few-shot, calibración y evaluación independiente, a fin de evitar contaminación del conjunto de pruebas.

---

## 19. Roadmap de implementación

| Fase | Alcance | Entregable |
|---|---|---|
| P0 | Contratos versionados | Features, hechos y evidencias |
| P1 | Generator estructurado | Generación de claims |
| P2 | Critic determinista | Hard gates y regresiones |
| P3 | Critic pedagógico | Evaluación estructurada |
| P4 | Motor de priorización | Priority score |
| P5 | HITL | Cola e interfaz de revisión |
| P6 | Corpus validado | Persistencia de conocimiento |
| P7 | RAG dinámico | Recuperación few-shot |
| P8 | Golden Dataset | Calibración y evaluación |
| P9 | ML de priorización | Selección asistida de revisiones |

### 19.1. Alcance mínimo recomendado del MVP

- Contrato versionado de features_json.
- Afirmaciones estructuradas.
- Referencias a evidencias.
- Critic determinista.
- Regeneración limitada.
- Critic pedagógico básico.
- Cola HITL.
- Priorización basada en reglas.
- Persistencia de correcciones.
- Métricas básicas.
- Muestreo de control.

### 19.2. Fuera del alcance inicial

- Framework multiagente complejo.
- Fine-tuning de LLM.
- Priorización HITL mediante ML.
- Aprendizaje por refuerzo.
- Validación estratégica completamente automatizada.
- Modificación automática de prompts en producción.

---

## 20. Evolución hacia ML

Una vez obtenida una cantidad suficiente de revisiones humanas, evaluar el entrenamiento de un clasificador que estime:

```text
P(explicación requiere revisión humana)
```

Features potenciales:

- Resultados del Critic pedagógico.
- Tipo de posición.
- Fase de la partida.
- Motivos detectados.
- Criticidad.
- Complejidad de variantes.
- Novedad.
- Historial del Generator.
- Desacuerdo entre evaluadores.
- Cantidad de afirmaciones.
- Evidencias disponibles.

Modelos candidatos:

- Logistic Regression.
- Random Forest.
- XGBoost.
- CatBoost.

La evaluación deberá considerar especialmente los errores que permitirían publicar explicaciones incorrectas sin revisión humana.

El modelo complementará las compuertas duras, pero no las reemplazará.

---

## 21. Principios arquitectónicos no negociables

1. El LLM no reemplaza el cálculo de Stockfish.
2. El LLM no reemplaza la verificación de python-chess.
3. La legalidad de una jugada no demuestra la validez causal de una explicación.
4. Las afirmaciones factuales deben estar respaldadas por evidencias.
5. Las interpretaciones no verificables deben identificarse explícitamente.
6. Las compuertas duras no pueden ser omitidas por decisiones del LLM ni por el priority_score.
7. Las revisiones humanas deben generar conocimiento reutilizable.
8. Las correcciones humanas deben revalidarse antes de incorporarse al corpus.
9. La automatización debe incorporar mecanismos de muestreo y control.
10. La criticidad previa debe mantenerse separada de la severidad posterior.
11. Los parámetros iniciales deben ser configurables y calibrados experimentalmente.
12. Las decisiones de publicación deben ser trazables y auditables.

---

## 22. Instrucciones para la revisión inicial en Cursor

Antes de implementar esta especificación:

1. Auditar el repositorio actual de ChessDash.
2. Identificar extractores, features y validadores existentes.
3. Identificar componentes reutilizables de Planner, Executor, Critic y Memory.
4. Revisar el estado de los módulos 07 y 08.
5. Revisar el Golden Dataset y su estructura actual.
6. Revisar el pipeline de análisis asíncrono existente.
7. Identificar posibles solapamientos con el módulo de planes estratégicos HITL.
8. Identificar cambios necesarios en PostgreSQL.
9. Evaluar el impacto sobre almacenamiento, procesamiento y costos.
10. Elaborar un gap analysis entre la implementación existente y esta especificación.
11. Proponer un plan incremental por PR.
12. Identificar riesgos técnicos, dependencias y criterios de aceptación.

### Restricciones de la revisión

- No modificar código fuente sin aprobación.
- No duplicar componentes existentes.
- No crear nuevas tablas sin evaluar reutilización de las actuales.
- No incorporar dependencias externas sin justificación.
- Priorizar compatibilidad con la arquitectura existente.
- Minimizar el impacto sobre almacenamiento y costos operativos.

### Entregables esperados

- Gap analysis.
- Inventario de componentes reutilizables.
- Propuesta de arquitectura adaptada al repositorio.
- Modelo de datos propuesto.
- Plan de implementación incremental.
- Estrategia de testing.
- Riesgos y decisiones pendientes.

---

## 23. Consideraciones finales

La modificación arquitectónica central consiste en pasar de un sistema de generación y verificación de texto a un sistema de generación y verificación de afirmaciones respaldadas por evidencias.

El HITL debe proporcionar simultáneamente:

1. Control de calidad inmediato.
2. Construcción de conocimiento pedagógico.
3. Calibración de evaluadores.
4. Mejora progresiva de la automatización.

Esta especificación constituye una propuesta de diseño. Los contratos, nombres de campos, pesos, umbrales, tablas y fases deberán contrastarse con el código existente antes de iniciar su implementación.
