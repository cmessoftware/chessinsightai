import { Chess } from 'chess.js'
import {
    getNodeAtPath,
    pathStepForward,
    pathsEqual,
} from './coachVariationTree.js'

export function sideToMoveFromFen(fen) {
    const stm = String(fen || '').split(/\s+/)[1]
    return stm === 'b' ? 'black' : 'white'
}

export function buildUci(from, to, promotion) {
    const base = `${from}${to}`
    if (!promotion) return base
    return `${base}${String(promotion).toLowerCase()}`
}

export function normalizeUci(uci) {
    return String(uci || '')
        .trim()
        .toLowerCase()
        .replace(/\s+/g, '')
}

export function normalizeSan(san) {
    return String(san || '')
        .trim()
        .replace(/[+#]+$/g, '')
}

export function expectedMainLineChild(root, path) {
    return getNodeAtPath(root, path)?.children?.[0] ?? null
}

export function isGmTurnAtPath(root, path, gmColor) {
    const fen = getNodeAtPath(root, path)?.fen
    if (!fen) return false
    return sideToMoveFromFen(fen) === gmColor
}

export function isGameComplete(root, path) {
    if (!path?.length) return false
    const node = getNodeAtPath(root, path)
    return !node?.children?.length
}

/** Advance cursor while side to move is the rival (auto-play main line). */
export function autoAdvanceRivalMoves(root, path, gmColor) {
    let current = [...(path ?? [])]
    for (let guard = 0; guard < 500; guard += 1) {
        const fen = getNodeAtPath(root, current)?.fen
        if (!fen) break
        if (sideToMoveFromFen(fen) === gmColor) break
        const next = pathStepForward(root, current)
        if (pathsEqual(next, current)) break
        current = next
    }
    return current
}

/**
 * @returns {{ ok: true } | { ok: false, expectedSan?: string, expectedUci?: string }}
 */
export function validateGmMove(root, path, { from, to, promotion }) {
    const expected = expectedMainLineChild(root, path)
    if (!expected) {
        return { ok: false, expectedSan: undefined }
    }
    const attemptUci = normalizeUci(buildUci(from, to, promotion))
    const expectedUci = normalizeUci(expected.uci)
    if (attemptUci === expectedUci) {
        return { ok: true }
    }
    const fen = getNodeAtPath(root, path)?.fen
    if (fen) {
        try {
            const chess = new Chess(fen)
            const piece =
                promotion === 'q' || promotion === 'r' || promotion === 'b' || promotion === 'n'
                    ? promotion
                    : promotion
                      ? String(promotion).toLowerCase()
                      : undefined
            const played = chess.move({ from, to, promotion: piece })
            if (
                played?.san &&
                expected.san &&
                normalizeSan(played.san) === normalizeSan(expected.san)
            ) {
                return { ok: true }
            }
        } catch {
            /* ignore illegal */
        }
    }
    return {
        ok: false,
        expectedSan: expected.san,
        expectedUci: expected.uci,
    }
}

export function pathAfterGmMove(root, path) {
    return pathStepForward(root, path ?? [])
}