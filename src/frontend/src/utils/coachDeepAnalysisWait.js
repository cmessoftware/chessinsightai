/** BUG-117: the board spinner follows the job id, not the presence of critical moves. */

export const COACH_DEEP_EMPTY = 'El análisis profundo terminó y no encontró jugadas críticas.'
export const COACH_DEEP_FAILED = 'El análisis profundo falló. Podés intentarlo de nuevo.'
export const COACH_DEEP_STATUS_UNKNOWN = 'No se pudo leer el estado del análisis profundo.'

/**
 * @param {{ status?: string, error_message?: string } | null | undefined} job
 */
export function coachDeepAnalysisWait(job) {
    const status = String(job?.status || '').trim()
    if (status === 'pending' || status === 'running') {
        return { waiting: true }
    }
    if (status === 'failed') {
        const message = String(job?.error_message || '').trim()
        return { waiting: false, failed: true, error: message || COACH_DEEP_FAILED }
    }
    if (status === 'cancelled') {
        return { waiting: false, cancelled: true }
    }
    if (status === 'completed') {
        return { waiting: false, completed: true }
    }
    return { waiting: false, failed: true, error: COACH_DEEP_STATUS_UNKNOWN }
}
