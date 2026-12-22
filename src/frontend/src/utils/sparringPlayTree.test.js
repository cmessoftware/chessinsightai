import { describe, expect, it } from 'vitest'
import {
    SPARRING_LEVELS,
    SPARRING_MODES,
    SPARRING_TIME_CONTROLS,
    buildSparringPlayTree,
    describeSparringAnalysis,
    describeSparringMode,
    describeSparringModeReview,
    describeSparringOrigin,
    describeSparringResult,
    sparringCoachAnalysisPath,
    formatSparringClock,
    isSparringHumanTurn,
    nextSparringPly,
    sparringLevelById,
    uciFromBoardMove,
} from './sparringPlayTree.js'

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'

describe('sparring play tree', () => {
    it('builds the main line from session moves', () => {
        const { error, tree } = buildSparringPlayTree({
            initial_fen: START,
            moves: [
                { uci: 'e2e4' },
                { uci: 'e7e5' },
            ],
        })
        expect(error).toBeNull()
        expect(tree.children[0].san).toBe('e4')
        expect(tree.children[0].children[0].san).toBe('e5')
    })

    it('replays prior moves before the live continuation', () => {
        const { error, tree } = buildSparringPlayTree({
            initial_fen: START,
            prior_moves: ['e2e4', 'e7e5'],
            moves: [{ uci: 'g1f3' }],
        })
        expect(error).toBeNull()
        expect(tree.children[0].san).toBe('e4')
        expect(tree.children[0].children[0].san).toBe('e5')
        expect(tree.children[0].children[0].children[0].san).toBe('Nf3')
        expect(
            describeSparringOrigin({
                origin: { kind: 'fen', history_complete: false },
            }),
        ).toBe('Continúa desde FEN · historia incompleta')
    })

    it('detects the human turn and the next ply', () => {
        const session = {
            status: 'active',
            human_color: 'white',
            current_fen: START,
            prior_moves: [],
            moves: [],
        }
        expect(isSparringHumanTurn(session)).toBe(true)
        expect(nextSparringPly(session)).toBe(1)
        expect(uciFromBoardMove({ from: 'e2', to: 'e4' })).toBe('e2e4')
        expect(formatSparringClock(65000)).toBe('1:05')
    })

    it('lists the Maia nets enabled for this trial', () => {
        expect(SPARRING_LEVELS.map((level) => level.botElo)).toEqual([1600, 1800])
        expect(sparringLevelById('missing').botElo).toBe(1600)
    })

    it('lists conversion, resistance and plan modes', () => {
        expect(SPARRING_MODES.map((item) => item.id)).toEqual([
            'normal',
            'conversion',
            'resistance',
            'plan',
        ])
        expect(describeSparringMode('resistance')).toBe('Resistencia')
        expect(
            describeSparringModeReview(
                {
                    review: {
                        separate_sides: true,
                        note: 'El resultado no certifica la conversión ni invalida la mejor defensa.',
                    },
                    rival_status: 'completed',
                },
                { mode: 'conversion', status: 'finished' },
            ),
        ).toBe('El resultado no certifica la conversión ni invalida la mejor defensa.')
    })

    it('offers the 10+5 rhythm with increment', () => {
        const rapid = SPARRING_TIME_CONTROLS.find((item) => item.id === '10+5')
        expect(rapid?.timeControl).toEqual({
            initial_ms: 10 * 60 * 1000,
            increment_ms: 5 * 1000,
        })
    })

    it('builds the Coach analysis path after the session job', () => {
        expect(sparringCoachAnalysisPath('game-1')).toBe('/coach/games/game-1/analysis')
        expect(describeSparringAnalysis({ status: 'running' })).toBe('Analizando la partida…')
        expect(describeSparringAnalysis({ status: 'completed' })).toBe(
            'El análisis de la partida está listo.',
        )
    })

    it('describes a finished session', () => {
        expect(
            describeSparringResult({
                status: 'finished',
                result: '0-1',
                termination_reason: 'resignation',
            }),
        ).toBe('0-1 · Rendición')
    })
})
