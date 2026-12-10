import { describe, expect, it } from 'vitest'
import { safeReferenceHref } from './externalReferenceHref.js'

describe('safeReferenceHref', () => {
    it('keeps http and mailto links', () => {
        expect(safeReferenceHref('https://lichess.org/study/abc')).toBe(
            'https://lichess.org/study/abc',
        )
        expect(safeReferenceHref('mailto:coach@example.com')).toBe('mailto:coach@example.com')
    })

    it('drops javascript and relative urls', () => {
        expect(safeReferenceHref('javascript:alert(1)')).toBeNull()
        expect(safeReferenceHref('/coach/games')).toBeNull()
        expect(safeReferenceHref('')).toBeNull()
    })
})
