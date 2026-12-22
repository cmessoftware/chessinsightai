import { Chess } from 'chess.js'
import { buildTreeFromMainLine, createEmptyRoot, mainLinePathForPlyCount } from './coachVariationTree.js'

export const SPARRING_ELO_MIN = 1100
export const SPARRING_ELO_MAX = 1900
export const SPARRING_ELO_STEP = 100

/** Redes Maia publicadas: un archivo de pesos por Elo. En esta prueba solo 1600 y 1800. */
export const SPARRING_LEVELS = [1600, 1800].map((botElo) => ({
    id: String(botElo),
    label: String(botElo),
    botElo,
}))

export const SPARRING_THINK_TIMES = [
    { id: 'instant', label: 'Instantáneo' },
    { id: 'fast', label: 'Rápido' },
    { id: 'normal', label: 'Normal' },
    { id: 'slow', label: 'Lento' },
]

export const SPARRING_TIME_CONTROLS = [
    { id: 'none', label: 'Sin reloj', timeControl: null },
    { id: '5+0', label: '5+0', timeControl: { initial_ms: 5 * 60 * 1000, increment_ms: 0 } },
    { id: '10+0', label: '10+0', timeControl: { initial_ms: 10 * 60 * 1000, increment_ms: 0 } },
    { id: '10+5', label: '10+5', timeControl: { initial_ms: 10 * 60 * 1000, increment_ms: 5 * 1000 } },
    { id: '15+10', label: '15+10', timeControl: { initial_ms: 15 * 60 * 1000, increment_ms: 10 * 1000 } },
]

export function sparringLevelById(levelId) {
    return SPARRING_LEVELS.find((item) => item.id === levelId) || SPARRING_LEVELS.find((item) => item.botElo === 1600) || SPARRING_LEVELS[0]
}

export function sparringTimeControlById(controlId) {
    return SPARRING_TIME_CONTROLS.find((item) => item.id === controlId) || SPARRING_TIME_CONTROLS[0]
}

export function formatSparringClock(ms) {
    const total = Math.max(0, Math.floor(Number(ms) || 0) / 1000)
    const minutes = Math.floor(total / 60)
    const seconds = Math.floor(total % 60)
    return `${minutes}:${String(seconds).padStart(2, '0')}`
}

export function isSparringHumanTurn(session) {
    if (!session || session.status !== 'active' || !session.current_fen) return false
    try {
        const chess = new Chess(session.current_fen)
        const turn = chess.turn() === 'w' ? 'white' : 'black'
        return turn === session.human_color
    } catch {
        return false
    }
}

export function nextSparringPly(session) {
    const prior = Array.isArray(session?.prior_moves) ? session.prior_moves.length : 0
    const played = Array.isArray(session?.moves) ? session.moves.length : 0
    return prior + played + 1
}

export function uciFromBoardMove({ from, to, promotion }) {
    if (!from || !to) return ''
    return `${from}${to}${promotion || ''}`
}

/** Árbol de la partida de sparring a partir de la FEN inicial y las UCI jugadas. */
export function buildSparringPlayTree(session) {
    const initialFen = session?.initial_fen
    if (!initialFen) {
        return { error: 'Falta la posición inicial.', tree: createEmptyRoot() }
    }
    try {
        const chess = new Chess(initialFen)
        const fens = [chess.fen()]
        const ucis = []
        const moves = []
        const prior = Array.isArray(session.prior_moves) ? session.prior_moves : []
        const playedMoves = [
            ...prior.map((uci) => ({ uci })),
            ...(session.moves || []),
        ]
        for (const item of playedMoves) {
            const uci = String(item?.uci || '')
            const played = chess.move({
                from: uci.slice(0, 2),
                to: uci.slice(2, 4),
                promotion: uci[4] || undefined,
            })
            if (!played) {
                return { error: `Jugada inválida: ${uci}`, tree: createEmptyRoot(initialFen) }
            }
            ucis.push(uci)
            moves.push({ san: played.san })
            fens.push(chess.fen())
        }
        return { error: null, tree: buildTreeFromMainLine(fens, ucis, moves) }
    } catch (err) {
        return { error: err.message || 'No se pudo armar el tablero.', tree: createEmptyRoot() }
    }
}

export function sparringCursorPath(session) {
    const prior = Array.isArray(session?.prior_moves) ? session.prior_moves.length : 0
    const played = Array.isArray(session?.moves) ? session.moves.length : 0
    return mainLinePathForPlyCount(prior + played)
}

export function describeSparringOrigin(session) {
    const origin = session?.origin || session?.model_config_snapshot?.origin
    if (!origin?.kind || origin.kind === 'start') return ''
    if (origin.kind === 'fen') {
        return origin.history_complete ? 'Continúa desde FEN' : 'Continúa desde FEN · historia incompleta'
    }
    if (origin.kind === 'pgn') {
        return origin.pgn_ply != null ? `Continúa desde PGN · ply ${origin.pgn_ply}` : 'Continúa desde PGN'
    }
    if (origin.kind === 'exercise') return 'Continúa desde ejercicio'
    return ''
}

export const SPARRING_MODES = [
    { id: 'normal', label: 'Normal' },
    { id: 'conversion', label: 'Conversión' },
    { id: 'resistance', label: 'Resistencia' },
    { id: 'plan', label: 'Plan' },
]

export function describeSparringMode(mode) {
    if (mode === 'conversion') return 'Conversión'
    if (mode === 'resistance') return 'Resistencia'
    if (mode === 'plan') return 'Plan'
    return 'Normal'
}

export function describeSparringModeReview(analysis, session) {
    const review = analysis?.review
    const separate = review?.separate_sides || session?.mode === 'conversion' || session?.mode === 'resistance'
    const terminal = session?.status === 'finished' || session?.status === 'cancelled' || Boolean(review)
    if (!separate || !terminal) return ''
    if (analysis?.rival_status && analysis.rival_status !== 'completed') {
        return 'Analizando las decisiones del alumno y los errores del rival por separado…'
    }
    return review?.note || 'El resultado no certifica la conversión ni invalida la mejor defensa.'
}

export function sparringCoachAnalysisPath(coachGameId) {
    const id = String(coachGameId || '').trim()
    if (!id) return ''
    return `/coach/games/${encodeURIComponent(id)}/analysis`
}

export function describeSparringAnalysis(analysis) {
    if (!analysis) return ''
    if (analysis.status === 'completed') return 'El análisis de la partida está listo.'
    if (analysis.status === 'failed') {
        return analysis.error_message || 'No se pudo analizar la partida.'
    }
    if (analysis.status === 'cancelled') return 'El análisis de la partida se canceló.'
    return 'Analizando la partida…'
}

export function describeSparringResult(session) {
    if (!session || (session.status !== 'finished' && session.status !== 'cancelled')) {
        return null
    }
    const result = session.result || '—'
    const reason = session.termination_reason || session.status
    const labels = {
        resign: 'Rendición',
        resignation: 'Rendición',
        abandon: 'Abandono',
        checkmate: 'Mate',
        stalemate: 'Ahogado',
        insufficient_material: 'Material insuficiente',
        threefold_repetition: 'Triple repetición',
        fifty_moves: 'Regla de 50 jugadas',
        timeout: 'Tiempo agotado',
        cancelled: 'Cancelada',
    }
    return `${result} · ${labels[reason] || reason}`
}
