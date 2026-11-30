/** PGM-FEAT-05: cp loss per GM ply and 0–100 attempt score (client-side MVP). */

import { sideToMoveFromFen } from './pgmPlaySession.js'
import {
    getNodeAtPath,
    pathStepForward,
    pathsEqual,
} from './coachVariationTree.js'

/** Centipeones restados por cada nivel de pista usado en el ply (FEAT-04). */
export const PGM_HINT_CP_PENALTY = 10

/** Si falló y reveló: penalidad base antes de sumar motor / pistas. */
export const PGM_REVEAL_BASE_CP = 120

/** Divisor: puntaje = 100 − (cp_loss medio / escala). */
export const PGM_SCORE_CP_SCALE = 2

export const PGM_MAX_PLY_CP = 400

/**
 * @typedef {'exact' | 'revealed'} PgmPlyOutcome
 * @typedef {{ outcome: PgmPlyOutcome, hintsUsed?: number, engineCpLoss?: number | null, san?: string }} PgmPlyScoreRow
 */

export function hintCpPenalty(hintsUsed = 0) {
    const n = Math.max(0, Math.min(3, Math.floor(Number(hintsUsed) || 0)))
    return n * PGM_HINT_CP_PENALTY
}

/**
 * @param {{ outcome: PgmPlyOutcome, hintsUsed?: number, engineCpLoss?: number | null }} row
 */
export function cpLossForGmPly({ outcome, hintsUsed = 0, engineCpLoss = null }) {
    const hints = hintCpPenalty(hintsUsed)
    if (outcome === 'exact') {
        return Math.min(PGM_MAX_PLY_CP, hints)
    }
    const base =
        typeof engineCpLoss === 'number' && engineCpLoss >= 0
            ? Math.max(engineCpLoss, PGM_REVEAL_BASE_CP)
            : PGM_REVEAL_BASE_CP
    return Math.min(PGM_MAX_PLY_CP, base + hints)
}

/**
 * @param {PgmPlyScoreRow[]} rows
 * @returns {{ score: number, averageCpLoss: number, plies: number }}
 */
export function scoreFromAttempt(rows) {
    if (!rows?.length) {
        return { score: 100, averageCpLoss: 0, plies: 0 }
    }
    const total = rows.reduce((sum, row) => sum + cpLossForGmPly(row), 0)
    const averageCpLoss = total / rows.length
    const raw = 100 - averageCpLoss / PGM_SCORE_CP_SCALE
    const score = Math.round(Math.max(0, Math.min(100, raw)))
    return { score, averageCpLoss: Math.round(averageCpLoss * 10) / 10, plies: rows.length }
}

/** Count main-line plies where the GM color is to move (for progress). */
export function countGmPliesInMainLine(root, gmColor) {
    if (!root?.fen || !gmColor) return 0
    let path = []
    let count = 0
    for (let guard = 0; guard < 600; guard += 1) {
        const fen = getNodeAtPath(root, path)?.fen
        if (!fen) break
        if (sideToMoveFromFen(fen) === gmColor) count += 1
        const next = pathStepForward(root, path)
        if (pathsEqual(next, path)) break
        path = next
    }
    return count
}