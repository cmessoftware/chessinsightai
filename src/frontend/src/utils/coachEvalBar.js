import {
    CP_CHART_MAX_CP,
    playerScoreToChartCp,
    playerScoreToCp,
    toWhiteStandardScore,
} from './engineEval.js'

/** Ancho de la barra más el hueco hasta el tablero. */
export const EVAL_BAR_SLOT_PX = 40

/**
 * Fracción de la barra que corresponde a las blancas (0–1).
 * Usa la misma escala ±2000 cp del gráfico. Sin evaluación, queda en el medio.
 */
export function evalBarWhiteShare(playerScore) {
    const chartCp = playerScoreToChartCp(playerScore)
    if (chartCp == null) return 0.5
    const clamped = Math.max(-CP_CHART_MAX_CP, Math.min(CP_CHART_MAX_CP, chartCp))
    return (clamped + CP_CHART_MAX_CP) / (CP_CHART_MAX_CP * 2)
}

/** Evaluación estándar en centipeones: + blancas, − negras. Mate como #N. */
export function formatEvalBarCp(playerScore) {
    const std = toWhiteStandardScore(playerScore)
    if (!std) return '—'
    if (std.kind === 'mate' || std.mate != null) {
        const mate = Number(std.mate)
        if (!Number.isFinite(mate) || mate === 0) return '—'
        return `#${mate}`
    }
    const cp = playerScoreToCp(std)
    if (cp == null) return '—'
    const rounded = Math.round(cp)
    if (rounded === 0) return '0'
    return (rounded > 0 ? '+' : '') + String(rounded)
}
