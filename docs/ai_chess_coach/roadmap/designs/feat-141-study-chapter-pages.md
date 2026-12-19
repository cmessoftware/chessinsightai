# FEAT-141 · Paginar la lista de capítulos del estudio

**Estado:** ✅ Done  
**Tracker:** [issues-coach-move-classification-pedagogy-mini-plan.md](./issues-coach-move-classification-pedagogy-mini-plan.md)  
**Rama:** `feature/11_141_study_chapter_pages`  
**Relacionado:** FEAT-110 (lista de capítulos), FEAT-138 (reordenar)

## Objetivo

En la vista de un capítulo, la lista de capítulos del estudio muestra **5 por página**. Si el estudio tiene más de 5 capítulos, aparecen controles de página. El capítulo abierto queda en la página que le corresponde.

## Comportamiento

- Página de 5 capítulos, en el orden actual del estudio.
- Con 5 o menos capítulos no hay paginación.
- Al abrir un capítulo, la lista salta a su página.
- El número de capítulo (`Capítulo 6 / 12`) sigue siendo el del estudio, no el de la página.
- Reordenar, renombrar y eliminar siguen igual sobre el capítulo visible.
- Los botones de capítulo anterior y siguiente recorren todo el estudio y cambian de página cuando hace falta.

## Superficie

- `CoachStudyChapterList` en la ficha del estudio y en pantalla completa.
- Cálculo de página en `coachStudyChapterOrder.js`.
