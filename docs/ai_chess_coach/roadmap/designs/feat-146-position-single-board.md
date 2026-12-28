# FEAT-146 · Un solo tablero en Cargar Posición

**Estado:** ✅ Done  
**Tracker:** [issues-coach-move-classification-pedagogy-mini-plan.md](./issues-coach-move-classification-pedagogy-mini-plan.md)  
**Rama:** `feature/11_146_position_single_board`  
**Relacionado:** FEAT-039, FEAT-103, BUG-137

## Objetivo

Cargar Posición muestra un solo tablero: el de análisis. Empieza vacío, como el editor de piezas. **Cargar posición** deja esa posición en el mismo tablero para seguir el análisis. **Guardar en Partidas** la registra después.

## Comportamiento

- No hay un segundo tablero arriba.
- El tablero queda entre el texto del FEN y los botones Cargar posición, Aplicar FEN al tablero, Posición inicial y Limpiar.
- Al entrar, el tablero de análisis está vacío y se pueden arrastrar piezas.
- **Aplicar FEN al tablero** actualiza ese tablero sin abrir el análisis.
- **Cargar posición** valida el FEN. Si falta un rey u otro dato, el aviso queda en castellano y el tablero sigue visible.
- Si el FEN es válido, el mismo tablero pasa a análisis.
- **Guardar en Partidas** registra la posición ya cargada.
- Verificado: Limpiar deja un solo tablero vacío; un FEN sin rey blanco muestra el aviso en castellano; Posición inicial carga el análisis en ese mismo tablero y aparece Guardar en Partidas.

## Superficie

- `CoachPositionPage.jsx`
- `CoachStudyWorkspace.jsx`
- `CoachFenPieceEditor.jsx`
