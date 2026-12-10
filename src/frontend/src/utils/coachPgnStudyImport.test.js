import { describe, expect, it } from 'vitest'
import { parsePgnHeaderTags } from './pgnHeaders.js'
import {
    applyPgnStudyImport,
    studyNameFromSingleGame,
} from './coachPgnStudyImport.js'

const ONE = `[Event "Ciudad"]
[White "Ana"]
[Black "Luis"]
[Result "*"]

1. e4 e5 (1. d4 d5) 2. Nf3 $1 *`

const FEN = `[Event "Pos"]
[SetUp "1"]
[FEN "8/8/8/4k3/8/8/4K3/8 w - - 0 1"]
[Result "*"]

*`

describe('applyPgnStudyImport', () => {
    it('leaves the PGN unchanged when both fields are empty', () => {
        const result = applyPgnStudyImport(`${ONE}\n`, { studyName: '  ', description: '' })
        expect(result).toEqual({ ok: true, pgn: `${ONE}\n` })
    })

    it('writes StudyName and keeps the player tags', () => {
        const result = applyPgnStudyImport(ONE, { studyName: 'Táctica "final" \\ uno' })
        expect(result.ok).toBe(true)
        expect(result.pgn).toContain('[StudyName "Táctica \\"final\\" \\\\ uno"]')
        expect(result.pgn).toContain('[White "Ana"]')
        expect(result.pgn).toContain('[Black "Luis"]')
        expect(result.pgn).toContain('[Event "Ciudad"]')
        expect(result.pgn).toContain('(1. d4 d5)')
        expect(result.pgn).toContain('$1')
    })

    it('inserts the description before the first move and keeps a previous comment', () => {
        const withComment = ONE.replace('\n1. e4', '\n{ya estaba} 1. e4')
        const result = applyPgnStudyImport(withComment, { description: 'Línea\n\ncon ñ {extra}' })
        expect(result.ok).toBe(true)
        expect(result.pgn).toContain('{Línea\ncon ñ (extra)\n}')
        expect(result.pgn).toContain('{ya estaba}')
        expect(result.pgn.indexOf('{Línea')).toBeLessThan(result.pgn.indexOf('1. e4'))
        const again = applyPgnStudyImport(result.pgn, { description: 'Línea\n\ncon ñ {extra}' })
        expect(again.pgn.match(/Línea/g)).toHaveLength(1)
    })

    it('does not duplicate a comment already stored as the initial comment', () => {
        const exported = `[Event "Ciudad"]

{ Línea
 vieja } 1. e4 *`
        const result = applyPgnStudyImport(exported, { description: 'Línea' })
        expect(result.pgn.match(/Línea/g)).toHaveLength(1)
        expect(result.pgn).toContain('vieja')
    })

    it('keeps SetUp and FEN and applies the same title to every game', () => {
        const batch = `${FEN}\n\n${ONE}`
        const result = applyPgnStudyImport(batch, { studyName: 'Estudio', description: 'Capítulo' })
        expect(result.ok).toBe(true)
        expect(result.pgn.match(/\[StudyName "Estudio"\]/g)).toHaveLength(2)
        expect(result.pgn.match(/\{Capítulo\}/g)).toHaveLength(2)
        expect(result.pgn).toContain('[SetUp "1"]')
        expect(result.pgn).toContain('[FEN "8/8/8/4k3/8/8/4K3/8 w - - 0 1"]')
        const tags = parsePgnHeaderTags(result.pgn)
        expect(tags.Event).toBe('Pos')
        expect(tags.White).toBeUndefined()
    })

    it('reads StudyName only from a single game', () => {
        expect(studyNameFromSingleGame('[Event "A"]\n[StudyName "Uno"]\n\n*')).toBe('Uno')
        expect(studyNameFromSingleGame(`${ONE}\n\n${FEN}`)).toBeNull()
        expect(studyNameFromSingleGame('   ')).toBeNull()
    })
})
