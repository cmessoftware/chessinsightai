# FEAT-128 · Historial de reportes del usuario

**Estado:** ✅ Done  
**Tracker:** [issues-coach-move-classification-pedagogy-mini-plan.md](./issues-coach-move-classification-pedagogy-mini-plan.md)  
**Issue:** [#271](https://github.com/cmessoftware/chessinsightai/issues/271)  
**Antecedente:** PR [#274](https://github.com/cmessoftware/chessinsightai/pull/274) usó **FEAT-122** (colisión con imágenes en GitHub, **FEAT-122** en #275).

## Objetivo

Listar reportes del usuario, estado y detalle; ampliar un reporte existente sin duplicar issues. El historial y el hilo están en **FEAT-123**. FEAT-128 agrega el filtro «Solo míos»: `GET /api/feedback/issues?mine=true` deja los reportes cuyo `**Usuario:**` coincide con la sesión, sin distinguir mayúsculas. El detalle y el comentario siguen en el mismo hilo.

## Relación con otros ítems

- **FEAT-123/124:** hilo sincronizado con GitHub Issues (lectura/escritura/cierre admin) — cubre gran parte del historial; revisar alcance antes de implementar FEAT-128 por separado.
- **FEAT-129:** en listado e historial, `#{número}` como texto sin enlace a GitHub.
- Ver [roadmap-id-collisions-2026-11.md](./roadmap-id-collisions-2026-11.md).