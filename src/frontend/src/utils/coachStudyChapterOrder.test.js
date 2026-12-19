import { describe, expect, it } from 'vitest'
import { moveChapterIds } from './coachStudyChapterOrder.js'

describe('moveChapterIds', () => {
    it('moves a chapter onto the dropped position', () => {
        expect(moveChapterIds(['a', 'b', 'c'], 'c', 'a')).toEqual(['c', 'a', 'b'])
        expect(moveChapterIds(['a', 'b', 'c'], 'a', 'c')).toEqual(['b', 'c', 'a'])
    })

    it('keeps the order when the drop does not change it', () => {
        expect(moveChapterIds(['a', 'b'], 'a', 'a')).toEqual(['a', 'b'])
        expect(moveChapterIds(['a', 'b'], 'z', 'a')).toEqual(['a', 'b'])
    })
})
