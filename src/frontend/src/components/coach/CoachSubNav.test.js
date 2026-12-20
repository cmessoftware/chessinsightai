import { describe, expect, it } from 'vitest'
import { activeCoachNavPath, COACH_SUB_NAV_ITEMS } from './CoachSubNav.jsx'

describe('PGM coach shell', () => {
    it('lists Jugar como GM in the Coach subnav', () => {
        const item = COACH_SUB_NAV_ITEMS.find((entry) => entry.path === '/coach/pgm')
        expect(item?.label).toBe('Jugar como GM')
    })

    it('keeps the play route under the PGM entry', () => {
        expect(activeCoachNavPath('/coach/pgm')).toBe('/coach/pgm')
        expect(activeCoachNavPath('/coach/pgm/play/abc')).toBe('/coach/pgm')
    })

    it('lists Sparring and keeps that route active', () => {
        const item = COACH_SUB_NAV_ITEMS.find((entry) => entry.path === '/coach/sparring')
        expect(item?.label).toBe('Sparring')
        expect(activeCoachNavPath('/coach/sparring')).toBe('/coach/sparring')
    })
})
