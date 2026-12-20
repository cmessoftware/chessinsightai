import { describe, expect, it } from 'vitest'
import {
    SPARRING_LEVELS,
    buildSparringPlayTree,
    describeSparringResult,
    formatSparringClock,
    isSparringHumanTurn,
    nextSparringPly,
    sparringLevelById,
    uciFromBoardMove,
} from './sparringPlayTree.js'

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'

describe('sparring play tree', () => {
    it('builds the main line from session moves', () => {
        const { error, tree } = buildSparringPlayTree({
            initial_fen: START,
            moves: [
                { uci: 'e2e4' },
                { uci: 'e7e5' },
            ],
        })
        expect(error).toBeNull()
        expect(tree.children[0].san).toBe('e4')
        expect(tree.children[0].children[0].san).toBe('e5')
    })

    it('detects the human turn and the next ply', () => {
        const session = {
            status: 'active',
            human_color: 'white',
            current_fen: START,
            prior_moves: [],
            moves: [],
        }
        expect(isSparringHumanTurn(session)).toBe(true)
        expect(nextSparringPly(session)).toBe(1)
        expect(uciFromBoardMove({ from: 'e2', to: 'e4' })).toBe('e2e4')
        expect(formatSparringClock(65000)).toBe('1:05')
    })

    it('lists the Maia nets enabled for this trial', () => {
        expect(SPARRING_LEVELS.map((level) => level.botElo)).toEqual([1600, 1800])
        expect(sparringLevelById('missing').botElo).toBe(1600)
    })

    it('describes a finished session', () => {
        expect(
            describeSparringResult({
                status: 'finished',
                result: '0-1',
                termination_reason: 'resignation',
            }),
        ).toBe('0-1 · Rendición')
    })
})
