/** MENT-BUG-07. The explanation keeps its current FEN. This only records when the board or the cursor differ. */

function sideToMove(fen) {
    const token = String(fen || '').trim().split(/\s+/)[1]
    if (token === 'w') return 'white'
    if (token === 'b') return 'black'
    return null
}

function sameFen(a, b) {
    const left = String(a || '').trim()
    const right = String(b || '').trim()
    if (!left || !right) return false
    return left === right
}

export function sideToMoveLabel(side) {
    if (side === 'white') return 'blancas'
    if (side === 'black') return 'negras'
    return '—'
}

/**
 * @param {{
 *   boardFen?: string | null,
 *   cursorFen?: string | null,
 *   decisionFen?: string | null,
 *   targetMoveUci?: string | null,
 *   targetMoveSan?: string | null,
 *   source?: 'client' | 'job',
 * }} input
 */
export function describeMentalDecisionContext({
    boardFen = null,
    cursorFen = null,
    decisionFen = null,
    targetMoveUci = null,
    targetMoveSan = null,
    source = 'client',
} = {}) {
    const fen = String(decisionFen || '').trim()
    if (!fen) return null
    const side = sideToMove(fen)
    const boardSide = sideToMove(boardFen)
    const boardMatches = sameFen(boardFen, fen)
    const cursorMatches = !String(cursorFen || '').trim() || sameFen(cursorFen, fen)
    const discrepancies = []
    if (boardFen && !boardMatches) discrepancies.push('board')
    if (side && boardSide && boardSide !== side) discrepancies.push('side')
    if (cursorFen && !cursorMatches) discrepancies.push('cursor')
    return {
        fen,
        sideToMove: side,
        sideLabel: sideToMoveLabel(side),
        targetMoveSan: targetMoveSan || null,
        targetMoveUci: targetMoveUci || null,
        source,
        sourceLabel: source === 'job' ? 'job' : 'cliente',
        discrepancies,
    }
}
