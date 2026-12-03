import { describe, expect, it } from 'vitest'
import {
    buildMentalReviewPayload,
    mentalReviewSaveError,
} from './mentalHumanReview.js'

const position = {
    pathKey: '0',
    ply: 1,
    fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1',
    side: 'black',
    targetMove: 'e5',
    rulesVersion: 'v1',
    appVersion: 'beta-test',
}

describe('mental human review', () => {
    it('asks for a judgment and a reason before saving', () => {
        expect(mentalReviewSaveError({ blind_judgment: '', blind_note: '' })).toMatch(/tranquila/)
        expect(mentalReviewSaveError({ blind_judgment: 'quiet', blind_note: '  ' })).toMatch(/motivo/)
    })

    it('keeps a disagreement only when it has a cause or a note', () => {
        const draft = {
            blind_judgment: 'quiet',
            blind_note: 'No hay contacto todavía.',
            criticality_agreement: 'disagree',
            candidate_agreement: '',
            discrepancy_cause: '',
            discrepancy_note: '',
        }
        expect(mentalReviewSaveError(draft)).toMatch(/causa/)
        const payload = buildMentalReviewPayload(
            { ...draft, discrepancy_cause: 'false_alarm' },
            position,
        )
        expect(payload.phase).toBe('model')
        expect(payload.fen_before).toBe(position.fen)
        expect(payload.side_to_move).toBe('black')
        expect(payload.blind_judgment).toBe('quiet')
    })

    it('records a blind note without comparing the model', () => {
        const payload = buildMentalReviewPayload(
            {
                blind_judgment: 'forced',
                blind_note: 'Una sola respuesta legal.',
                human_candidates: 'Nxe5',
                criticality_agreement: '',
                candidate_agreement: '',
                discrepancy_cause: '',
                discrepancy_note: '',
            },
            position,
        )
        expect(payload.phase).toBe('blind')
        expect(payload.human_candidates).toBe('Nxe5')
        expect(payload.rules_version).toBe('v1')
    })
})