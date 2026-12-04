import { describe, expect, it } from 'vitest'
import {
    coachDeepAnalysisUsername,
    coachPovChoices,
    coachPovColor,
    coachPovSelection,
    resolveCoachPlayerColor,
} from './coachPlayerColor.js'

describe('resolveCoachPlayerColor', () => {
    it('uses explicit player_color', () => {
        expect(resolveCoachPlayerColor({ player_color: 'black' })).toBe('black')
    })

    it('infers from player_username vs PGN names', () => {
        expect(
            resolveCoachPlayerColor({
                player_username: 'cmess1315',
                white_player: 'alice',
                black_player: 'cmess1315',
            }),
        ).toBe('black')
    })

    it('defaults to white', () => {
        expect(resolveCoachPlayerColor({})).toBe('white')
    })
})

describe('coachDeepAnalysisUsername', () => {
    it('keeps the saved player username', () => {
        expect(
            coachDeepAnalysisUsername({
                player_username: 'cmess1315',
                white_player: 'Alice',
                black_player: 'cmess1315',
            }),
        ).toBe('cmess1315')
    })

    it('uses the PGN name of the resolved color', () => {
        expect(
            coachDeepAnalysisUsername({
                player_color: 'black',
                white_player: 'Alice',
                black_player: 'Bob',
            }),
        ).toBe('Bob')
    })
})

describe('coachPovChoices', () => {
    const game = {
        player_username: 'BlueLion777',
        white_player: 'cmess4401',
        black_player: 'BlueLion777',
    }

    it('lists both PGN names with their color', () => {
        expect(coachPovChoices(game)).toEqual([
            { username: 'cmess4401', color: 'white', label: 'cmess4401 (blancas)' },
            { username: 'BlueLion777', color: 'black', label: 'BlueLion777 (negras)' },
        ])
    })

    it('selects the saved POV when it matches a header', () => {
        expect(coachPovSelection(game)).toBe('BlueLion777')
        expect(coachPovColor(game, 'cmess4401')).toBe('white')
    })

    it('keeps an explicit choice that is one of the players', () => {
        expect(coachPovSelection(game, 'cmess4401')).toBe('cmess4401')
        expect(coachPovSelection(game, 'otra persona')).toBe('cmess4401')
    })
})
