import { describe, expect, it } from 'vitest'
import { evalBarWhiteShare, formatEvalBarCp } from './coachEvalBar.js'

describe('formatEvalBarCp', () => {
    it('shows centipawns from white, not pawns', () => {
        expect(formatEvalBarCp({ playerColor: 'white', kind: 'cp', cp: 40, mate: null })).toBe('+40')
        expect(formatEvalBarCp({ playerColor: 'black', kind: 'cp', cp: 120, mate: null })).toBe('-120')
        expect(formatEvalBarCp({ playerColor: 'white', kind: 'cp', cp: 0, mate: null })).toBe('0')
    })

    it('shows mate from the white side', () => {
        expect(formatEvalBarCp({ playerColor: 'white', kind: 'mate', cp: null, mate: 2 })).toBe('#2')
        expect(formatEvalBarCp({ playerColor: 'black', kind: 'mate', cp: null, mate: 3 })).toBe('#-3')
    })

    it('uses a dash when there is no score', () => {
        expect(formatEvalBarCp(null)).toBe('—')
    })
})

describe('evalBarWhiteShare', () => {
    it('stays in the middle without a score and at zero', () => {
        expect(evalBarWhiteShare(null)).toBe(0.5)
        expect(evalBarWhiteShare({ playerColor: 'white', kind: 'cp', cp: 0, mate: null })).toBe(0.5)
    })

    it('grows toward white when the score is positive', () => {
        expect(evalBarWhiteShare({ playerColor: 'white', kind: 'cp', cp: 2000, mate: null })).toBe(1)
        expect(evalBarWhiteShare({ playerColor: 'white', kind: 'cp', cp: -2000, mate: null })).toBe(0)
    })
})
