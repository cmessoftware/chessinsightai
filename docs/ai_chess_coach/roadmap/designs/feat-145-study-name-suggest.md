# FEAT-145 · Sugerir estudios existentes al escribir el nombre

**Estado:** ✅ Done  
**Tracker:** [issues-coach-move-classification-pedagogy-mini-plan.md](./issues-coach-move-classification-pedagogy-mini-plan.md)  
**Rama:** `feature/11_145_study_name_suggest`  
**Relacionado:** FEAT-097, FEAT-103, FEAT-109, FEAT-143, FEAT-144

## Objetivo

Si el nombre se escribe a mano, dos estudios pueden quedar con textos casi iguales. Al escribir las primeras letras, el formulario ofrece los estudios ya cargados.

## Comportamiento

- La lista muestra estudios cuyo nombre empieza con lo escrito, sin distinguir mayúsculas.
- Se puede elegir uno o seguir escribiendo un nombre nuevo.
- Superficies: importar PGN, encabezado del PGN (`StudyName`), Cargar Posición y Nueva partida.
- Al escribir las primeras letras, la lista filtra por prefijo y permite elegir un estudio existente o seguir con un nombre nuevo.

## Superficie

- `StudyNameField.jsx`
- `studyNameSuggestions.js`
- `PgnImportPanel.jsx`, `CoachPgnHeadersDialog.jsx`, `CoachPositionPage.jsx`, `CoachNewGameDialog.jsx`
