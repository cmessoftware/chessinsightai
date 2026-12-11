import { Chess } from 'chess.js'

const SQUARE = /^[a-h][1-8]$/

/**
 * @param {string} fen
 * @returns {import('chess.js').Chess | null}
 */
function chessFromFen(fen) {
    try {
        return new Chess(fen)
    } catch {
        return null
    }
}

/** Destinos legales únicos. Varias coronaciones al mismo cuadro cuentan una vez. */
export function legalDestinationSquares(fen, from) {
    const chess = chessFromFen(fen)
    if (!chess || !SQUARE.test(from || '')) return []
    const seen = new Set()
    const dests = []
    for (const move of chess.moves({ square: from, verbose: true })) {
        if (seen.has(move.to)) continue
        seen.add(move.to)
        dests.push(move.to)
    }
    return dests
}

const SELECTED_STYLE = { backgroundColor: 'rgba(20, 120, 60, 0.55)' }
const DEST_STYLE = { backgroundColor: 'rgba(20, 120, 60, 0.28)' }

/** Origen y destinos legales. No pisa el anillo de FEAT-075 (eso va en backgroundImage). */
export function tapSelectionStyles(fen, selected) {
    if (!selected) return {}
    const styles = { [selected]: { ...SELECTED_STYLE } }
    for (const square of legalDestinationSquares(fen, selected)) {
        styles[square] = { ...DEST_STYLE }
    }
    return styles
}

/**
 * Un toque sobre el tablero jugable.
 * Sin origen, un círculo marcado se borra y no selecciona pieza.
 * Con origen, un destino legal arma la misma jugada que el arrastre.
 *
 * @param {{ fen: string, selected: string | null, square: string, circleMarked?: boolean }} input
 * @returns {{ selected: string | null, move: { from: string, to: string } | null, clearCircle: boolean }}
 */
export function applyTapToMove({ fen, selected, square, circleMarked = false }) {
    const chess = chessFromFen(fen)
    if (!chess || !SQUARE.test(square || '')) {
        return { selected: null, move: null, clearCircle: false }
    }
    const piece = chess.get(square)
    const ownPiece = Boolean(piece && piece.color === chess.turn())

    if (!selected) {
        if (circleMarked) {
            return { selected: null, move: null, clearCircle: true }
        }
        if (ownPiece) {
            return { selected: square, move: null, clearCircle: false }
        }
        return { selected: null, move: null, clearCircle: false }
    }

    if (square === selected) {
        return { selected: null, move: null, clearCircle: false }
    }
    if (ownPiece) {
        return { selected: square, move: null, clearCircle: false }
    }
    if (legalDestinationSquares(fen, selected).includes(square)) {
        return { selected: null, move: { from: selected, to: square }, clearCircle: false }
    }
    return { selected, move: null, clearCircle: false }
}
