import { describe, expect, it } from 'vitest'
import { describePgmFinish } from './pgmFinishSummary.js'

describe('describePgmFinish', () => {
    it('reads a white GM win from 1-0', () => {
        const summary = describePgmFinish({ result: '1-0', gmColor: 'white' })
        expect(summary.outcome).toBe('win')
        expect(summary.headline).toBe('El GM ganó')
    })

    it('reads a black GM loss from 1-0', () => {
        expect(describePgmFinish({ result: '1-0', gmColor: 'black' }).outcome).toBe('loss')
    })

    it('treats a missing result as unfinished', () => {
        const summary = describePgmFinish({ result: '*', gmColor: 'white' })
        expect(summary.outcome).toBe('unfinished')
        expect(summary.detail).toMatch(/abandono/i)
    })

    it('labels a draw', () => {
        expect(describePgmFinish({ result: '1/2-1/2', gmColor: 'black' }).outcome).toBe('draw')
    })
})
