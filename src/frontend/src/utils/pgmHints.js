import { Chess } from 'chess.js'
import { expectedMainLineChild } from './pgmPlaySession.js'
import { getNodeAtPath } from './coachVariationTree.js'

const PIECE_ES = {
    p: 'peón',
    n: 'caballo',
    b: 'alfil',
    r: 'torre',
    q: 'dama',
    k: 'rey',
}

/** Max hint tier (1..3) for PGM-FEAT-04. */
export const PGM_HINT_MAX_LEVEL = 3

export function gmExpectedMove(root, path) {
    return expectedMainLineChild(root, path)
}

export function pgmCommentAfterGmMove(root, gmMovePath) {
    if (!gmMovePath?.length) return ''
    const node = getNodeAtPath(root, gmMovePath)
    return String(node?.pgnComment || '').trim()
}

/**
 * @param {import('./coachVariationTree.js').TreeNode | null | undefined} node
 * @param {string} fen
 * @param {number} level 1..3
 */
export function buildPgmHintText(node, fen, level) {
    if (!node || level < 1) return ''
    const uci = String(node.uci || '').trim().toLowerCase()
    if (uci.length < 4) {
        if (level >= 3 && node.san) return `Pista 3: jugada ${node.san}.`
        return ''
    }
    const from = uci.slice(0, 2)
    const to = uci.slice(2, 4)
    if (level === 1) {
        const piece = pieceLabelAt(fen, from)
        return `Pista 1: pieza a mover — ${piece} (${from}).`
    }
    if (level === 2) {
        return `Pista 2: casilla destino — ${to}.`
    }
    return `Pista 3: jugada ${node.san || uci}.`
}

export function pieceLabelAt(fen, square) {
    try {
        const chess = new Chess(fen)
        const piece = chess.get(square)
        if (!piece) return `pieza en ${square}`
        const name = PIECE_ES[piece.type] || 'pieza'
        const color = piece.color === 'w' ? 'blanca' : 'negra'
        return `${name} ${color}`
    } catch {
        return `pieza en ${square}`
    }
}