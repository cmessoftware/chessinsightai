/** Board badge colors for PGN NAGs (FEAT-091). Same values tint the symbol in the move list. */
export const NAG_BADGE = Object.freeze({
    '!!': { bg: '#1baca6', fg: '#fff' },
    '!': { bg: '#629924', fg: '#fff' },
    '!?': { bg: '#5c8a2b', fg: '#fff' },
    '?!': { bg: '#e69f00', fg: '#fff' },
    '?': { bg: '#e69f00', fg: '#fff' },
    '??': { bg: '#ca3431', fg: '#fff' },
    '+-': { bg: '#f4f4f4', fg: '#222' },
    '-+': { bg: '#222', fg: '#fff' },
    '==': { bg: '#6b6b6b', fg: '#fff' },
})

export function nagBadgeColors(nag) {
    const symbol = String(nag || '').trim()
    return NAG_BADGE[symbol] || { bg: '#333', fg: '#fff' }
}

/** Text color for a NAG in the PGN list. Light badge fills use the badge ink so the mark stays visible. */
export function nagPgnColor(nag) {
    const colors = nagBadgeColors(nag)
    return colors.bg === '#f4f4f4' ? colors.fg : colors.bg
}

/** Destination square of a UCI move (`e2e4` → `e4`, `e7e8q` → `e8`). */
export function uciDestinationSquare(uci) {
    const text = String(uci || '')
    if (text.length < 4) return null
    const square = text.slice(2, 4)
    return /^[a-h][1-8]$/.test(square) ? square : null
}

/**
 * Top-right of the square, in the viewer's orientation.
 * @returns {{ left: number, top: number, size: number }}
 */
export function glyphBadgeBox(square, orientation, boardWidth) {
    const file = square.charCodeAt(0) - 97
    const rank = Number(square[1])
    const squareSize = boardWidth / 8
    const col = orientation === 'black' ? 7 - file : file
    const row = orientation === 'black' ? rank - 1 : 8 - rank
    const size = Math.max(14, Math.round(squareSize * 0.42))
    return {
        left: col * squareSize + squareSize - size - 1,
        top: row * squareSize + 1,
        size,
    }
}
