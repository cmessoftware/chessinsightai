import { describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import {
    autoAdvanceRivalMoves,
    buildUci,
    isGmTurnAtPath,
    validateGmMove,
} from './pgmPlaySession.js'
import { buildTreeFromMainLine, createEmptyRoot } from './coachVariationTree.js'

function lineFromSanList(sans) {
    const chess = new Chess()
    const fens = [chess.fen()]
    const ucis = []
    const moves = []
    for (const san of sans) {
        const m = chess.move(san)
        moves.push({ san: m.san })
        ucis.push(`${m.from}${m.to}${m.promotion ? m.promotion : ''}`)
        fens.push(chess.fen())
    }
    return buildTreeFromMainLine(fens, ucis, moves)
}

describe('pgmPlaySession', () => {
    it('auto-advances rival until black GM to move', () => {
        const root = lineFromSanList(['e4', 'e5', 'Nf3'])
        const path = autoAdvanceRivalMoves(root, [], 'black')
        expect(path).toEqual([0])
        expect(isGmTurnAtPath(root, path, 'black')).toBe(true)
    })

    it('validates GM move by UCI on main line', () => {
        const root = lineFromSanList(['e4', 'e5', 'Nf3'])
        const path = [0, 0]
        const ok = validateGmMove(root, path, { from: 'g1', to: 'f3' })
        expect(ok.ok).toBe(true)
    })

    it('rejects wrong GM move', () => {
        const root = lineFromSanList(['e4', 'e5', 'Nf3'])
        const path = [0, 0]
        const bad = validateGmMove(root, path, { from: 'b1', to: 'c3' })
        expect(bad.ok).toBe(false)
        expect(bad.expectedSan).toBe('Nf3')
    })
})
