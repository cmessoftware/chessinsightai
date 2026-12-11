import { describe, expect, it } from 'vitest'
import { applyTapToMove, legalDestinationSquares, tapSelectionStyles } from './coachTapToMove.js'

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
const PROMOTE = '8/P7/8/8/8/8/8/4K2k w - - 0 1'

describe('applyTapToMove', () => {
    it('marks an own piece and lists its legal squares', () => {
        const step = applyTapToMove({ fen: START, selected: null, square: 'e2' })
        expect(step).toEqual({ selected: 'e2', move: null, clearCircle: false })
        expect(legalDestinationSquares(START, 'e2')).toEqual(['e3', 'e4'])
        expect(tapSelectionStyles(START, 'e2').e4.backgroundColor).toBeTruthy()
    })

    it('plays a legal destination and keeps an explicit path for promotion', () => {
        expect(applyTapToMove({ fen: START, selected: 'e2', square: 'e4' }).move).toEqual({
            from: 'e2',
            to: 'e4',
        })
        const promo = applyTapToMove({ fen: PROMOTE, selected: 'a7', square: 'a8' })
        expect(promo.move).toEqual({ from: 'a7', to: 'a8' })
        expect(legalDestinationSquares(PROMOTE, 'a7')).toEqual(['a8'])
    })

    it('does not move to an illegal square and can cancel or retarget', () => {
        expect(applyTapToMove({ fen: START, selected: 'e2', square: 'e5' })).toEqual({
            selected: 'e2',
            move: null,
            clearCircle: false,
        })
        expect(applyTapToMove({ fen: START, selected: 'e2', square: 'e2' }).selected).toBeNull()
        expect(applyTapToMove({ fen: START, selected: 'e2', square: 'd2' }).selected).toBe('d2')
    })

    it('clears a circle only when nothing is selected', () => {
        expect(
            applyTapToMove({ fen: START, selected: null, square: 'e2', circleMarked: true }),
        ).toEqual({ selected: null, move: null, clearCircle: true })
        expect(
            applyTapToMove({ fen: START, selected: 'e2', square: 'e4', circleMarked: true }).move,
        ).toEqual({ from: 'e2', to: 'e4' })
        expect(
            applyTapToMove({ fen: START, selected: 'e2', square: 'd2', circleMarked: true }),
        ).toEqual({ selected: 'd2', move: null, clearCircle: false })
    })

    it('ignores a broken position', () => {
        expect(applyTapToMove({ fen: 'not-a-fen', selected: 'e2', square: 'e4' })).toEqual({
            selected: null,
            move: null,
            clearCircle: false,
        })
    })
})
