/** PGM-FEAT-06: historical PGN result for the end-of-attempt summary. */

function normalizeResult(result) {
    const raw = String(result || '')
        .trim()
        .replace('½', '1/2')
    return raw || '*'
}

/**
 * @param {{ result?: string, gmColor?: 'white' | 'black' }} input
 */
export function describePgmFinish({ result, gmColor } = {}) {
    const code = normalizeResult(result)
    if (code === '*') {
        return {
            code,
            outcome: 'unfinished',
            headline: 'Sin resultado',
            detail: 'La partida quedó inconclusa o hubo abandono.',
        }
    }
    if (code === '1/2-1/2') {
        return {
            code,
            outcome: 'draw',
            headline: 'Tablas',
            detail: 'Resultado histórico 1/2-1/2.',
        }
    }
    if (code === '1-0' || code === '0-1') {
        const whiteWins = code === '1-0'
        const gmWins =
            (gmColor === 'white' && whiteWins) || (gmColor === 'black' && !whiteWins)
        return {
            code,
            outcome: gmWins ? 'win' : 'loss',
            headline: gmWins ? 'El GM ganó' : 'El GM perdió',
            detail: `Resultado histórico ${code}.`,
        }
    }
    return {
        code,
        outcome: 'other',
        headline: code,
        detail: 'Resultado histórico de la partida.',
    }
}
