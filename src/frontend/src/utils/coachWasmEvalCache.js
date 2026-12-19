/**
 * FEAT-132: evaluaciones WASM del gráfico, por partida y línea principal.
 * Sobreviven a un refresco del navegador. Otra línea no reutiliza el resultado.
 */

export const WASM_EVAL_CACHE_VERSION = 1
const STORAGE_PREFIX = 'chessinsight.coach.wasmEval.v1'

function storageKey(gameId) {
    const id = String(gameId || '').trim() || 'local'
    return `${STORAGE_PREFIX}:${id}`
}

/**
 * @param {unknown} score
 * @returns {boolean}
 */
function isStoredScore(score) {
    if (!score || typeof score !== 'object') return false
    const row = /** @type {{ kind?: string, cp?: unknown, mate?: unknown }} */ (score)
    if (row.kind !== 'cp' && row.kind !== 'mate') return false
    if (row.cp != null && !Number.isFinite(Number(row.cp))) return false
    if (row.mate != null && !Number.isFinite(Number(row.mate))) return false
    return row.cp != null || row.mate != null
}

/**
 * @param {{ gameId?: string | null, signature: string, depth: number }} query
 * @returns {Record<string, object> | null}
 */
export function loadWasmEvalCache({ gameId, signature, depth }) {
    if (!signature || typeof localStorage === 'undefined') return null
    try {
        const raw = localStorage.getItem(storageKey(gameId))
        if (!raw) return null
        const parsed = JSON.parse(raw)
        if (parsed.version !== WASM_EVAL_CACHE_VERSION) return null
        if (parsed.signature !== signature || parsed.depth !== depth) return null
        const scores = {}
        for (const [fen, score] of Object.entries(parsed.scoreByFen || {})) {
            if (isStoredScore(score)) scores[fen] = score
        }
        return Object.keys(scores).length ? scores : null
    } catch {
        return null
    }
}

/**
 * @param {{
 *   gameId?: string | null,
 *   signature: string,
 *   depth: number,
 *   scoreByFen: Record<string, object>,
 * }} input
 */
export function saveWasmEvalCache({ gameId, signature, depth, scoreByFen }) {
    if (!signature || typeof localStorage === 'undefined') return
    const scores = {}
    for (const [fen, score] of Object.entries(scoreByFen || {})) {
        if (isStoredScore(score)) scores[fen] = score
    }
    if (!Object.keys(scores).length) return
    try {
        localStorage.setItem(
            storageKey(gameId),
            JSON.stringify({
                version: WASM_EVAL_CACHE_VERSION,
                signature,
                depth,
                scoreByFen: scores,
            }),
        )
    } catch {
        /* quota or private mode */
    }
}

/** @param {{ cp?: number | null }[] | null | undefined} series */
export function wasmEvalSeriesHasPoints(series) {
    return Boolean(series?.some((point) => point?.cp != null && Number.isFinite(point.cp)))
}
