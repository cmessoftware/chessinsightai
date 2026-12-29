# FEAT-143 · Nombre de estudio en Nueva partida

**Estado:** ✅ Done  
**Tracker:** [issues-coach-move-classification-pedagogy-mini-plan.md](./issues-coach-move-classification-pedagogy-mini-plan.md)  
**Rama:** `feature/11_143_new_game_study_name`  
**Relacionado:** FEAT-083 (Nueva partida), FEAT-103 (StudyName en Cargar Posición), FEAT-139 (capítulo del estudio abierto)

## Objetivo

No había un FEAT que pidiera el nombre del estudio al crear **Nueva partida**. FEAT-083 crea la partida y deja editar el encabezado después. FEAT-103 ya pide `StudyName` en Cargar Posición. FEAT-139, si la partida abierta pertenece a un estudio, copia ese nombre al capítulo nuevo.

**Nueva partida** pide el nombre del estudio, igual que Cargar Posición. El nombre queda en `StudyName`.

## Comportamiento

- En Partidas y en el análisis, **Nueva partida** abre un diálogo con nombre de estudio y nombre de capítulo.
- El nombre de estudio es opcional. Vacío crea una partida suelta, como antes.
- Si hay estudio, la partida queda como capítulo. El capítulo vacío usa el siguiente número (`Capítulo N`).
- Si la partida abierta ya pertenece a un estudio, el diálogo propone ese nombre y el siguiente capítulo. Se puede cambiar o borrar.
- El nombre se puede seguir editando después en el encabezado del PGN.

## Superficie

- `CoachNewGameDialog.jsx`
- `CoachGamesPanel.jsx`, `CoachStudyWorkspace.jsx`
