# FEAT-144 · Crear un estudio desde el listado de Estudios

**Estado:** ⬜ Todo  
**Tracker:** [issues-coach-move-classification-pedagogy-mini-plan.md](./issues-coach-move-classification-pedagogy-mini-plan.md)  
**Rama prevista:** `feature/11_144_create_study_from_list`  
**Relacionado:** FEAT-110 (listado de Estudios), FEAT-143 (nombre de estudio en Nueva partida), FEAT-103 (Cargar Posición)

## Objetivo

En `/coach/estudios` se listan los estudios ya cargados. Hoy un estudio nuevo aparece cuando se importa un PGN con `StudyName`, se guarda una posición o se crea **Nueva partida** con nombre de estudio. El listado no tiene una acción para empezar un estudio vacío.

## Comportamiento candidato

- Un botón **Nuevo estudio** en el listado abre un diálogo con el nombre del estudio.
- El nombre es obligatorio y queda en `StudyName`.
- Al confirmar, se crea un capítulo vacío (`Capítulo 1`, posición inicial, sin jugadas) y se abre su análisis.
- Si el nombre coincide exactamente con un estudio existente, el capítulo nuevo se agrega a ese estudio. No se crea otro estudio por una diferencia mínima de texto; esa ayuda es FEAT-145.
- El listado vacío también muestra el botón.

## Fuera de este ítem

- No implementado en esta documentación.
- No cambia la importación ni Cargar Posición.
