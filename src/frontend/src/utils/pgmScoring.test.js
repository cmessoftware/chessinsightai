import { describe, expect, it } from 'vitest'
import {
    PGM_HINT_CP_PENALTY,
    PGM_REVEAL_BASE_CP,
    cpLossForGmPly,
    scoreFromAttempt,
} from './pgmScoring.js'

describe('pgmScoring', () => {
    it('exact move only adds hint penalty', () => {
        expect(cpLossForGmPly({ outcome: 'exact', hintsUsed: 2 })).toBe(2 * PGM_HINT_CP_PENALTY)
    })

    it('revealed uses base plus hints', () => {
        expect(cpLossForGmPly({ outcome: 'revealed', hintsUsed: 1 })).toBe(
            PGM_REVEAL_BASE_CP + PGM_HINT_CP_PENALTY,
        )
    })

    it('normalizes attempt to 0–100', () => {
        const perfect = scoreFromAttempt([{ outcome: 'exact', hintsUsed: 0 }])
        expect(perfect.score).toBe(100)
        const bad = scoreFromAttempt([
            { outcome: 'revealed', hintsUsed: 3 },
            { outcome: 'revealed', hintsUsed: 0 },
        ])
        expect(bad.score).toBeLessThan(perfect.score)
    })
})