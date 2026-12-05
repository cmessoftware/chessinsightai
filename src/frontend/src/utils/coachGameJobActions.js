/** Estado del job Stockfish guardado en la partida. */
export function jobStatusForGame(game, jobStatusById) {
    if (!game?.analysis_job_id) return null
    return game.analysis_job_status ?? jobStatusById?.get(game.analysis_job_id) ?? null
}

/** Pendiente, en curso o fallido: el análisis no terminó. */
export function isIncompleteServerAnalysis(status) {
    return status === 'pending' || status === 'running' || status === 'failed'
}

/** Sin job, o análisis que no terminó: se puede encolar de nuevo. */
export function canQueueAnalysis(game, jobStatusById) {
    if (!game?.analysis_job_id) return true
    return isIncompleteServerAnalysis(jobStatusForGame(game, jobStatusById))
}

/** Una partida se puede borrar aunque el análisis no haya terminado. */
export function canDeleteGame() {
    return true
}

export function analyzeGameActionLabel(game, jobStatusById) {
    const status = jobStatusForGame(game, jobStatusById)
    return isIncompleteServerAnalysis(status) ? 'Reintentar' : 'Analizar'
}
