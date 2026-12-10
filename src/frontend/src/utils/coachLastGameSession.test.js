import { describe, expect, it } from 'vitest'
import { pickCoachHomeGame } from './coachLastGameSession.js'

const games = [
    { id: 'a', client_analyzed: false },
    { id: 'b', client_analyzed: true },
    { id: 'c', client_analyzed: false },
]

describe('pickCoachHomeGame', () => {
    it('prefers the saved game, then a classified one, then the first', () => {
        expect(pickCoachHomeGame(games, 'c')?.id).toBe('c')
        expect(pickCoachHomeGame(games, 'missing')?.id).toBe('b')
        expect(pickCoachHomeGame(games, null)?.id).toBe('b')
        expect(pickCoachHomeGame([{ id: 'z', client_analyzed: false }], null)?.id).toBe('z')
    })

    it('returns null when there are no games', () => {
        expect(pickCoachHomeGame([], 'a')).toBeNull()
        expect(pickCoachHomeGame(null, 'a')).toBeNull()
    })
})