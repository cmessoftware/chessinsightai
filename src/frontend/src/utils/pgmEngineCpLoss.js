import { Chess } from 'chess.js'
import { getStockfishBrowserEngine } from '../engine/clientStockfishEngine.js'
import { PGM_REVEAL_BASE_CP } from './pgmScoring.js'

const evalCache = new Map()

function cacheKey(fen, depth) {
    return `${depth}:${fen}`
}

function evalCpWhitePov(line) {
    if (!line) return 0
    if (line.mate != null) {
        if (line.mate > 0) return 10000
        if (line.mate < 0) return -10000
        return 0
    }
    return Number(line.cp) || 0
}

function evalCpForGm(line, gmColor) {
    const w = evalCpWhitePov(line)
    return gmColor === 'white' ? w : -w
}

async function analyzeFen(fen, depth) {
    const key = cacheKey(fen, depth)
    if (evalCache.has(key)) return evalCache.get(key)
    const engine = await getStockfishBrowserEngine()
    const raw = await engine.analyze({ fen, depth, multipv: 1 }, { priority: 'normal' })
    const line = raw[0] || null
    evalCache.set(key, line)
    return line
}

/**
 * Stockfish WASM: cp loss vs posición tras la jugada del GM (POV del GM).
 * @returns {Promise<number>}
 */
export async function engineCpLossForWrongMove(
    fenBefore,
    { from, to, promotion },
    refFenAfterGm,
    gmColor,
    { depth = 12 } = {},
) {
    try {
        const chess = new Chess(fenBefore)
        const applied = chess.move({
            from,
            to,
            promotion: promotion || undefined,
        })
        if (!applied) return PGM_REVEAL_BASE_CP
        const userFen = chess.fen()
        const [refLine, userLine] = await Promise.all([
            analyzeFen(refFenAfterGm, depth),
            analyzeFen(userFen, depth),
        ])
        const refCp = evalCpForGm(refLine, gmColor)
        const userCp = evalCpForGm(userLine, gmColor)
        return Math.max(0, Math.min(400, refCp - userCp))
    } catch {
        return PGM_REVEAL_BASE_CP
    }
}