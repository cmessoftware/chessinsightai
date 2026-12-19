import { beforeEach, describe, expect, it } from 'vitest'
import {
    loadWasmEvalCache,
    saveWasmEvalCache,
    wasmEvalSeriesHasPoints,
} from './coachWasmEvalCache.js'

describe('coachWasmEvalCache', () => {
    /** @type {Record<string, string>} */
    const store = {}

    beforeEach(() => {
        Object.keys(store).forEach((key) => delete store[key])
        global.localStorage = {
            getItem: (key) => store[key] ?? null,
            setItem: (key, value) => {
                store[key] = value
            },
            removeItem: (key) => {
                delete store[key]
            },
        }
    })

    it('restores scores for the same game and line', () => {
        const score = { playerColor: 'white', kind: 'cp', cp: 34, mate: null }
        saveWasmEvalCache({
            gameId: 'g1',
            signature: 'line-a',
            depth: 10,
            scoreByFen: { 'fen-a': score },
        })
        expect(
            loadWasmEvalCache({ gameId: 'g1', signature: 'line-a', depth: 10 }),
        ).toEqual({ 'fen-a': score })
    })

    it('ignores another line or another depth', () => {
        saveWasmEvalCache({
            gameId: 'g1',
            signature: 'line-a',
            depth: 10,
            scoreByFen: { 'fen-a': { kind: 'cp', cp: 0, mate: null } },
        })
        expect(loadWasmEvalCache({ gameId: 'g1', signature: 'line-b', depth: 10 })).toBeNull()
        expect(loadWasmEvalCache({ gameId: 'g1', signature: 'line-a', depth: 12 })).toBeNull()
    })

    it('detects a chart that already has points', () => {
        expect(wasmEvalSeriesHasPoints([{ cp: null }, { cp: 12 }])).toBe(true)
        expect(wasmEvalSeriesHasPoints([{ cp: null }])).toBe(false)
    })
})