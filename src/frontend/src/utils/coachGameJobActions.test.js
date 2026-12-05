import { describe, expect, it } from 'vitest'
import {
    analyzeGameActionLabel,
    canDeleteGame,
    canQueueAnalysis,
    isIncompleteServerAnalysis,
} from './coachGameJobActions.js'

const jobs = new Map([
    ['run', 'running'],
    ['wait', 'pending'],
    ['bad', 'failed'],
    ['ok', 'completed'],
])

describe('incomplete server analysis', () => {
    it('treats pending, running and failed as incomplete', () => {
        expect(isIncompleteServerAnalysis('pending')).toBe(true)
        expect(isIncompleteServerAnalysis('running')).toBe(true)
        expect(isIncompleteServerAnalysis('failed')).toBe(true)
        expect(isIncompleteServerAnalysis('completed')).toBe(false)
    })

    it('lets an unfinished game be deleted and queued again', () => {
        const running = { id: 'g', analysis_job_id: 'run' }
        expect(canDeleteGame(running, jobs)).toBe(true)
        expect(canQueueAnalysis(running, jobs)).toBe(true)
        expect(analyzeGameActionLabel(running, jobs)).toBe('Reintentar')
    })

    it('does not requeue a completed analysis from the games row', () => {
        const done = { id: 'g', analysis_job_id: 'ok' }
        expect(canQueueAnalysis(done, jobs)).toBe(false)
        expect(canDeleteGame(done, jobs)).toBe(true)
        expect(analyzeGameActionLabel(done, jobs)).toBe('Analizar')
    })

    it('queues a game that has no job', () => {
        expect(canQueueAnalysis({ id: 'g' }, jobs)).toBe(true)
        expect(analyzeGameActionLabel({ id: 'g' }, jobs)).toBe('Analizar')
    })
})
