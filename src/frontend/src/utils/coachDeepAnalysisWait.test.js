import { describe, expect, it } from 'vitest'
import { COACH_DEEP_FAILED, coachDeepAnalysisWait } from './coachDeepAnalysisWait.js'

describe('coachDeepAnalysisWait', () => {
    it('keeps waiting while the job is open, even if older critical moves exist', () => {
        expect(coachDeepAnalysisWait({ status: 'pending' })).toEqual({ waiting: true })
        expect(coachDeepAnalysisWait({ status: 'running' })).toEqual({ waiting: true })
    })

    it('stops on failure and keeps the server message', () => {
        expect(coachDeepAnalysisWait({ status: 'failed', error_message: 'Stockfish cortó' })).toEqual({
            waiting: false,
            failed: true,
            error: 'Stockfish cortó',
        })
        expect(coachDeepAnalysisWait({ status: 'failed' }).error).toBe(COACH_DEEP_FAILED)
    })

    it('stops when the job completes or is cancelled, including zero critical moves', () => {
        expect(coachDeepAnalysisWait({ status: 'completed' })).toEqual({ waiting: false, completed: true })
        expect(coachDeepAnalysisWait({ status: 'cancelled' })).toEqual({ waiting: false, cancelled: true })
    })
})
