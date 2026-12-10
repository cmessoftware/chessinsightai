import { describe, expect, it } from 'vitest'
import {
    defaultCoachGamesColumnOrder,
    defaultVisibleCoachGamesColumns,
    moveCoachGamesColumn,
    normalizeCoachGamesColumnOrder,
    normalizeVisibleCoachGamesColumns,
    visibleCoachGamesColumnIds,
} from './coachGamesTableColumns.js'

describe('coachGamesTableColumns', () => {
    it('defaults include all columns', () => {
        const set = defaultVisibleCoachGamesColumns()
        expect(set.has('partida')).toBe(true)
        expect(set.has('eco')).toBe(true)
        expect(set.has('actions')).toBe(true)
    })

    it('always keeps locked columns when user hides everything else', () => {
        const next = normalizeVisibleCoachGamesColumns(['eco'])
        expect(next.has('partida')).toBe(true)
        expect(next.has('actions')).toBe(true)
        expect(next.has('eco')).toBe(true)
        expect(next.has('opening')).toBe(false)
    })

    it('includes rhythm column in defaults', () => {
        expect(defaultVisibleCoachGamesColumns().has('rhythm')).toBe(true)
    })

    it('includes manual analysis column in defaults', () => {
        expect(defaultVisibleCoachGamesColumns().has('manual_analysis')).toBe(true)
    })

    it('includes the import date column in defaults', () => {
        expect(defaultVisibleCoachGamesColumns().has('imported_at')).toBe(true)
    })

    it('moves a column onto the drop target and keeps the rest', () => {
        const order = defaultCoachGamesColumnOrder()
        const next = moveCoachGamesColumn(order, 'eco', 'white_player')
        expect(next.indexOf('eco')).toBeLessThan(next.indexOf('white_player'))
        expect(next).toHaveLength(order.length)
        expect(new Set(next)).toEqual(new Set(order))
    })

    it('drops unknown ids and appends columns that are missing', () => {
        const next = normalizeCoachGamesColumnOrder(['actions', 'nope', 'eco'])
        expect(next[0]).toBe('actions')
        expect(next[1]).toBe('eco')
        expect(next).toContain('partida')
        expect(next).not.toContain('nope')
    })

    it('shows visible columns in the saved order', () => {
        const visible = new Set(['actions', 'eco', 'partida'])
        expect(visibleCoachGamesColumnIds(['actions', 'eco', 'partida'], visible)).toEqual([
            'actions',
            'eco',
            'partida',
        ])
    })
})
