import { describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import {
    assessDecisionPoint,
    closeCandidateSpread,
    detectNotableCritical,
    classifyCandidateMove,
    orderTopMovesByCategory,
    runAntiBlunderChecks,
    suggestPauseSeconds,
} from './coachMental1600.js'

function playSans(fen, sans) {
    const chess = new Chess(fen)
    for (const san of sans) {
        chess.move(san)
    }
    return chess.fen()
}

describe('coachMental1600', () => {
    it('starting position is fast mode with C1 step', () => {
        const result = assessDecisionPoint({ fen: new Chess().fen(), playerElo: 1600 })
        expect(result.mode).toBe('fast')
        expect(result.pause_seconds).toBe(10)
        expect(result.thinking_plan.some((s) => s.node_id === 'C1')).toBe(true)
    })

    it('a large eval shift stays in the post-move review and does not change prior criticality', () => {
        const fen = new Chess().fen()
        const quiet = assessDecisionPoint({ fen, playedMoveUci: 'e2e4', scoreDiffBefore: 20, scoreDiffAfter: 30 })
        const blunder = assessDecisionPoint({ fen, playedMoveUci: 'a2a3', scoreDiffBefore: 20, scoreDiffAfter: 150 })
        expect(blunder.mode).toBe('fast')
        expect(blunder.mode).toBe(quiet.mode)
        expect(blunder.triggers.map((t) => t.code)).toEqual(quiet.triggers.map((t) => t.code))
        expect(blunder.triggers.some((t) => t.code === 'E11')).toBe(false)
        expect(blunder.meta.post_move_review).toMatchObject({ code: 'E11', eval_shift_cp: 130 })
        expect(quiet.meta.post_move_review).toBeUndefined()
    })

    it('keeps the exercise free of the played move, the later eval, and the result', () => {
        const fen = new Chess().fen()
        const before = assessDecisionPoint({ fen })
        const after = assessDecisionPoint({
            fen,
            playedMoveUci: 'e2e4',
            scoreDiffBefore: 10,
            scoreDiffAfter: 400,
            result: '0-1',
        })
        expect(after.exercise).toEqual(before.exercise)
        expect(JSON.stringify(after.exercise)).not.toMatch(/e2e4|0-1/)
        expect(after.review.played_move_uci).toBe('e2e4')
        expect(after.review.post_move_review).toMatchObject({ code: 'E11', eval_shift_cp: 390 })
        expect(after.mode).toBe(before.mode)
    })

    it('quiet sicilian line after d6 is not critical from captures alone', () => {
        const fen = playSans(undefined, ['e4', 'c5', 'd4', 'd6'])
        const result = assessDecisionPoint({ fen })
        expect(result.mode).toBe('fast')
        expect(result.triggers.some((t) => t.code === 'E2')).toBe(false)
    })

    it('reads a central capture and a pawn tempo from the previous move, not from an empty FEN history', () => {
        const captureFen = playSans(undefined, ['e4', 'e5', 'd4', 'exd4'])
        const capturePrior = playSans(undefined, ['e4', 'e5', 'd4'])
        const capture = assessDecisionPoint({
            fen: captureFen,
            lastOpponentMoveUci: 'e5d4',
            grandparentFen: capturePrior,
        })
        expect(capture.triggers.some((t) => t.code === 'E6')).toBe(true)
        expect(assessDecisionPoint({ fen: captureFen }).triggers.some((t) => t.code === 'E6')).toBe(false)

        const tempoPrior = playSans(undefined, ['e4', 'Nc6', 'd4', 'a6'])
        const tempoFen = playSans(undefined, ['e4', 'Nc6', 'd4', 'a6', 'd5'])
        const tempo = assessDecisionPoint({
            fen: tempoFen,
            lastOpponentMoveUci: 'd4d5',
            grandparentFen: tempoPrior,
        })
        expect(tempo.triggers.some((t) => t.code === 'E4')).toBe(true)
        expect(assessDecisionPoint({ fen: tempoFen }).triggers.some((t) => t.code === 'E4')).toBe(false)
    })

    it('exd4 recapture position is critical (notable)', () => {
        const fen = playSans(undefined, ['e4', 'e5', 'd4', 'exd4'])
        const prior = playSans(undefined, ['e4', 'e5', 'd4'])
        const chessPrior = new Chess(prior)
        const exd4 = chessPrior.moves({ verbose: true }).find((m) => m.san === 'exd4')
        const notable = detectNotableCritical(new Chess(fen), exd4)
        expect(notable.length).toBeGreaterThan(0)
        const result = assessDecisionPoint({
            fen,
            lastOpponentMoveUci: `${exd4.from}${exd4.to}`,
            grandparentFen: prior,
        })
        expect(result.mode).toBe('critical')
    })

    it('suggestPauseSeconds respects elo bands', () => {
        expect(suggestPauseSeconds('rapid', 1300)).toBe(8)
        expect(suggestPauseSeconds('rapid', 1900)).toBe(15)
    })

    it('keeps engine order and does not promote a check because it is D1', () => {
        const chess = new Chess('4k3/8/8/8/8/8/8/3QK3 w - - 0 1')
        const ordered = orderTopMovesByCategory(chess, ['e1e2', 'd1d8'])
        expect(ordered.map((row) => row.uci)).toEqual(['e1e2', 'd1d8'])
        expect(ordered[0].category).not.toBe('D1')
        expect(ordered[1].category).toBe('D1')
        expect(ordered[1].evidence).toContain('Jaque')
    })

    it('labels a new attack by the mover as D2, not a move by the opponent', () => {
        const chess = new Chess('8/8/8/8/p7/8/8/1N2K2k w - - 0 1')
        const nc3 = chess.moves({ verbose: true }).find((m) => m.san === 'Nc3')
        const classified = classifyCandidateMove(chess, nc3)
        expect(classified.category).toBe('D2')
        expect(classified.evidence).toContain('a4')
    })

    it('labels a move that defends a hanging piece as D4', () => {
        const chess = new Chess('b6k/8/8/8/8/5N2/8/K4B2 w - - 0 1')
        const bg2 = chess.moves({ verbose: true }).find((m) => m.from === 'f1' && m.to === 'g2')
        expect(bg2).toBeTruthy()
        const classified = classifyCandidateMove(chess, bg2)
        expect(classified.category).toBe('D4')
        expect(classified.evidence).toContain('f3')
    })

    it('leaves a king step without a plan undetermined', () => {
        const chess = new Chess('4k3/8/8/8/8/8/8/4K3 w - - 0 1')
        const ke2 = chess.moves({ verbose: true }).find((m) => m.san === 'Ke2')
        expect(classifyCandidateMove(chess, ke2).category).toBe('undetermined')
    })

    function cpLine(uci, cp, depth = 12) {
        return { uci, depth, score: { playerColor: 'white', kind: 'cp', cp, mate: null } }
    }

    it('does not call three moves close when there are no scores', () => {
        const fen = new Chess().fen()
        const result = assessDecisionPoint({ fen, candidateCount: 3, topMovesUci: ['e2e4', 'd2d4', 'g1f3'] })
        expect(result.triggers.some((t) => t.code === 'E10')).toBe(false)
        expect(closeCandidateSpread([{ uci: 'e2e4' }, { uci: 'd2d4' }, { uci: 'g1f3' }])).toBeNull()
    })

    it('fires E10 only when the top scores are within 50 cp', () => {
        const fen = new Chess().fen()
        const close = assessDecisionPoint({
            fen,
            candidateLines: [cpLine('e2e4', 30), cpLine('d2d4', 20), cpLine('g1f3', 10)],
        })
        const e10 = close.triggers.find((t) => t.code === 'E10')
        expect(e10).toBeTruthy()
        expect(e10.evidence[0]).toContain('POV white')
        expect(e10.evidence[0]).toContain('profundidad 12')

        const far = assessDecisionPoint({
            fen,
            candidateLines: [cpLine('e2e4', 300), cpLine('d2d4', 20), cpLine('g1f3', 10)],
        })
        expect(far.triggers.some((t) => t.code === 'E10')).toBe(false)
    })

    it('does not treat a mate and a quiet centipawn eval as close', () => {
        const spread = closeCandidateSpread([
            { uci: 'a2a3', depth: 14, score: { playerColor: 'white', kind: 'mate', cp: null, mate: 1 } },
            cpLine('e2e4', 30, 14),
            cpLine('d2d4', 20, 14),
        ])
        expect(spread.close).toBe(false)
    })

    it('sees attacks and defenders of the side that is not to move', () => {
        const hanging = assessDecisionPoint({
            fen: '4r1k1/8/8/8/8/8/4Q3/6K1 w - - 0 1',
        })
        expect(hanging.triggers.some((t) => t.code === 'E8')).toBe(true)

        const defended = assessDecisionPoint({
            fen: '4r1k1/8/8/8/8/8/4Q3/4K3 w - - 0 1',
        })
        expect(defended.triggers.some((t) => t.code === 'E8')).toBe(false)

        const pawnAttack = assessDecisionPoint({
            fen: '8/8/8/3p4/2B5/8/8/4K2k w - - 0 1',
        })
        expect(pawnAttack.triggers.some((t) => t.code === 'E8')).toBe(true)

        const pawnDefended = assessDecisionPoint({
            fen: '8/8/8/3p4/2B5/1P6/8/4K2k w - - 0 1',
        })
        expect(pawnDefended.triggers.some((t) => t.code === 'E8')).toBe(false)
    })

    it('does not call a defended queen free material', () => {
        const hanging = assessDecisionPoint({
            fen: 'q6k/8/2B5/8/8/8/8/4K3 w - - 0 1',
        })
        expect(hanging.triggers.some((t) => t.code === 'E1')).toBe(true)

        const defended = assessDecisionPoint({
            fen: 'q6k/8/2B5/8/8/8/r7/4K3 w - - 0 1',
        })
        expect(defended.triggers.some((t) => t.code === 'E1')).toBe(false)
    })

    it('runAntiBlunderChecks flags obvious major capture allowed', () => {
        const fen = 'rnbqkb1r/pppp1ppp/5n2/4p2Q/4P3/8/PPPP1PPP/RNB1KBNR w KQkq - 2 3'
        const chess = new Chess(fen)
        const qxf7 = chess.moves({ verbose: true }).find((m) => m.san === 'Qxf7+')
        expect(qxf7).toBeTruthy()
        const failed = runAntiBlunderChecks(chess, qxf7)
        expect(failed).toContain('S3')
        expect(failed).not.toContain('S2')
    })

    it('does not treat giving mate as leaving your own king in check', () => {
        const fen = playSans(undefined, ['e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'Nf6'])
        const chess = new Chess(fen)
        const mate = chess.moves({ verbose: true }).find((m) => m.san === 'Qxf7#')
        expect(mate).toBeTruthy()
        expect(runAntiBlunderChecks(chess, mate)).not.toContain('S2')
    })
})
