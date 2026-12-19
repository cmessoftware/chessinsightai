import { describe, expect, it } from 'vitest'
import {
    chapterPageCount,
    chapterPageForIndex,
    chaptersForPage,
    clampChapterPage,
    moveChapterIds,
} from './coachStudyChapterOrder.js'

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

describe('study chapter pages', () => {
    const chapters = Array.from({ length: 12 }, (_, index) => ({ game_id: `g${index + 1}` }))

    it('uses five chapters per page', () => {
        expect(chapterPageCount(0)).toBe(1)
        expect(chapterPageCount(5)).toBe(1)
        expect(chapterPageCount(6)).toBe(2)
        expect(chapterPageCount(12)).toBe(3)
        expect(chapterPageForIndex(0)).toBe(1)
        expect(chapterPageForIndex(4)).toBe(1)
        expect(chapterPageForIndex(5)).toBe(2)
        expect(chapterPageForIndex(11)).toBe(3)
    })

    it('returns the chapters of the requested page with study indexes', () => {
        expect(chaptersForPage(chapters, 1).map((row) => row.chapter.game_id)).toEqual([
            'g1',
            'g2',
            'g3',
            'g4',
            'g5',
        ])
        expect(chaptersForPage(chapters, 2).map((row) => row.chapterIndex)).toEqual([5, 6, 7, 8, 9])
        expect(chaptersForPage(chapters, 3).map((row) => row.chapter.game_id)).toEqual(['g11', 'g12'])
        expect(clampChapterPage(9, 12)).toBe(3)
        expect(chaptersForPage(chapters, 9).map((row) => row.chapter.game_id)).toEqual(['g11', 'g12'])
    })
})
