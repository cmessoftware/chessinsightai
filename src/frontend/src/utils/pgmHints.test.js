import { describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import {
    PGM_HINT_MAX_LEVEL,
    buildPgmHintText,
    gmExpectedMove,
    pgmCommentAfterGmMove,
} from './pgmHints.js'
import { buildTreeFromMainLine } from './coachVariationTree.js'

function treeWithComment() {
    const chess = new Chess()
    const fens = [chess.fen()]
    const ucis = []
    const moves = []
    const m1 = chess.move('e4')
    moves.push({ san: m1.san })
    ucis.push('e2e4')
    fens.push(chess.fen())
    const root = buildTreeFromMainLine(fens, ucis, moves)
    root.children[0].pgnComment = 'Control del centro.'
    return root
}

describe('pgmHints', () => {
    it('escalates hint levels', () => {
        const root = treeWithComment()
        const fen = root.fen
        const node = gmExpectedMove(root, [])
        expect(buildPgmHintText(node, fen, 1)).toMatch(/peón/)
        expect(buildPgmHintText(node, fen, 2)).toMatch(/destino — e4/)
        expect(buildPgmHintText(node, fen, 3)).toMatch(/e4/)
    })

    it('reads comment on played GM node only', () => {
        const root = treeWithComment()
        expect(pgmCommentAfterGmMove(root, [0])).toBe('Control del centro.')
        expect(pgmCommentAfterGmMove(root, [])).toBe('')
    })

    it('exposes max hint level', () => {
        expect(PGM_HINT_MAX_LEVEL).toBe(3)
    })
})