import { describe, expect, it } from 'vitest'
import { describeMentalDecisionContext } from './mentalDecisionContext.js'

const BEFORE = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
const AFTER_E4 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1'
const BLACK_TO_MOVE = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 2'

describe('describeMentalDecisionContext', () => {
    it('records the board after a selected PGN move against the position before it', () => {
        const context = describeMentalDecisionContext({
            boardFen: AFTER_E4,
            cursorFen: AFTER_E4,
            decisionFen: BEFORE,
            targetMoveSan: 'e4',
            targetMoveUci: 'e2e4',
            source: 'client',
        })
        expect(context.sideLabel).toBe('blancas')
        expect(context.targetMoveSan).toBe('e4')
        expect(context.sourceLabel).toBe('cliente')
        expect(context.discrepancies).toEqual(['board', 'side', 'cursor'])
    })

    it('keeps a critical job aligned when the board shows fen_before', () => {
        const context = describeMentalDecisionContext({
            boardFen: BEFORE,
            cursorFen: BEFORE,
            decisionFen: BEFORE,
            targetMoveSan: 'e4',
            targetMoveUci: 'e2e4',
            source: 'job',
        })
        expect(context.sourceLabel).toBe('job')
        expect(context.discrepancies).toEqual([])
    })

    it('records a critical cursor that sits before the decision while the board shows fen_before', () => {
        const context = describeMentalDecisionContext({
            boardFen: AFTER_E4,
            cursorFen: BEFORE,
            decisionFen: AFTER_E4,
            targetMoveUci: 'e7e5',
            source: 'job',
        })
        expect(context.sideLabel).toBe('negras')
        expect(context.discrepancies).toEqual(['cursor'])
    })

    it('treats a variation like a selected move: the board is the child, the decision is the parent', () => {
        const context = describeMentalDecisionContext({
            boardFen: AFTER_E4,
            cursorFen: AFTER_E4,
            decisionFen: BEFORE,
            targetMoveSan: 'e4',
            source: 'client',
        })
        expect(context.discrepancies).toContain('board')
    })

    it('does not treat a flipped board as a mismatch when black is to move', () => {
        const context = describeMentalDecisionContext({
            boardFen: BLACK_TO_MOVE,
            cursorFen: BLACK_TO_MOVE,
            decisionFen: BLACK_TO_MOVE,
            targetMoveSan: 'Nf6',
            source: 'client',
        })
        expect(context.sideToMove).toBe('black')
        expect(context.discrepancies).toEqual([])
    })
})
