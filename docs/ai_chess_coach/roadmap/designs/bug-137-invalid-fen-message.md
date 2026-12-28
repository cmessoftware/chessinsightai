# BUG-137 · FEN inválido en Cargar Posición

**Estado:** ✅ Done  
**Tracker:** [issues-coach-move-classification-pedagogy-mini-plan.md](./issues-coach-move-classification-pedagogy-mini-plan.md)  
**Rama:** `feature/11_137_invalid_fen_message`  
**Relacionado:** FEAT-039, FEAT-103, FEAT-146

## Problema

Si el FEN no es válido para el análisis, por ejemplo si falta el rey blanco, Cargar Posición deja la pantalla en negro. La consola muestra `Invalid FEN: missing white king`.

El editor de piezas admite configuraciones incompletas. El análisis no.

## Comportamiento

- **Cargar posición** valida el FEN antes de abrir el análisis.
- Si no se puede cargar, la pantalla sigue visible y muestra el motivo en castellano.
- Un error inesperado del análisis también queda en un aviso, sin pantalla negra.
- El tablero único de FEAT-146 se mantiene entre el FEN y los botones.

## Superficie

- `parseFenInput.js`
- `CoachPositionPage.jsx`
- `CoachRenderErrorBoundary.jsx`
- `coachCapturedPieces.js`
