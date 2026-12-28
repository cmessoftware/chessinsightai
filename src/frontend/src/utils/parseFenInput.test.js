import { describe, expect, it } from 'vitest'
import { fenErrorMessageEs, parseFenInput, STARTING_FEN } from './parseFenInput.js'

describe('parseFenInput', () => {
    it('accepts full starting position', () => {
        const r = parseFenInput(STARTING_FEN)
        expect(r.ok).toBe(true)
        expect(r.fen).toBe(STARTING_FEN)
    })

    it('completes 4-field FEN with halfmove and fullmove', () => {
        const short = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3'
        const r = parseFenInput(short)
        expect(r.ok).toBe(true)
        expect(r.fen.split(' ').length).toBe(6)
    })

    it('rejects empty input', () => {
        expect(parseFenInput('').ok).toBe(false)
    })

    it('rejects garbage', () => {
        expect(parseFenInput('not a fen').ok).toBe(false)
    })

    it('explains a missing king in Spanish', () => {
        const r = parseFenInput('8/8/8/8/8/8/8/4k3 w - - 0 1')
        expect(r.ok).toBe(false)
        expect(r.error).toBe('No se puede cargar la posición: falta el rey blanco.')
    })

    it('maps chess.js reasons to Spanish', () => {
        expect(fenErrorMessageEs('Invalid FEN: missing black king')).toBe(
            'No se puede cargar la posición: falta el rey negro.',
        )
    })

    it('accepts illegal placement with allowIllegal', () => {
        const r = parseFenInput('K1k5/8/8/8/8/8/8/8 w - - 0 1', { allowIllegal: true })
        expect(r.ok).toBe(true)
        expect(r.fen).toContain('K1k5')
    })
})
