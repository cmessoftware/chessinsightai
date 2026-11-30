import { describe, expect, it } from 'vitest'
import { buildPgmPlayTree } from './pgmPlayTree.js'
import { expectedMainLineChild } from './pgmPlaySession.js'

const PGN_WITH_VAR = `[Event "t"]
[White "A"]
[Black "B"]

1. e4 e5 (1... c5) 2. Nf3 Nc6 *`

describe('pgmPlayTree', () => {
    it('uses main line not first variation for validation', () => {
        const { tree } = buildPgmPlayTree(PGN_WITH_VAR)
        expect(expectedMainLineChild(tree, [])?.san).toBe('e4')
        expect(expectedMainLineChild(tree, [0])?.san).toBe('e5')
        expect(expectedMainLineChild(tree, [0, 0])?.san).toBe('Nf3')
    })
})