/** MENT-FEAT-01. A saved note is this reviewer's record, not a correction of the model. */

export const BLIND_JUDGMENTS = Object.freeze([
    { value: 'quiet', label: 'Tranquila' },
    { value: 'pause', label: 'Requiere pausa' },
    { value: 'forced', label: 'Forzada' },
])

export const AGREEMENTS = Object.freeze([
    { value: '', label: 'Sin comparar todavía' },
    { value: 'agree', label: 'De acuerdo' },
    { value: 'partial', label: 'Parcial' },
    { value: 'disagree', label: 'En desacuerdo' },
])

export const DISCREPANCY_CAUSES = Object.freeze([
    { value: '', label: 'Sin causa' },
    { value: 'position', label: 'Posición o turno' },
    { value: 'omission', label: 'Omisión' },
    { value: 'false_alarm', label: 'Falsa alerta' },
    { value: 'category', label: 'Categoría' },
    { value: 'explanation', label: 'Explicación incompleta' },
    { value: 'missing_data', label: 'Faltan datos' },
    { value: 'preference', label: 'Preferencia pedagógica' },
])

const DISAGREEMENTS = new Set(['partial', 'disagree'])

export function emptyMentalReviewDraft() {
    return {
        blind_judgment: '',
        blind_note: '',
        human_candidates: '',
        criticality_agreement: '',
        candidate_agreement: '',
        discrepancy_cause: '',
        discrepancy_note: '',
    }
}

export function mentalReviewSaveError(draft) {
    if (!draft?.blind_judgment) {
        return 'Elegí si la posición es tranquila, requiere pausa o es forzada.'
    }
    if (!String(draft.blind_note || '').trim()) {
        return 'Anotá el motivo del juicio.'
    }
    const disagrees =
        DISAGREEMENTS.has(draft.criticality_agreement) ||
        DISAGREEMENTS.has(draft.candidate_agreement)
    if (
        disagrees &&
        !String(draft.discrepancy_note || '').trim() &&
        !draft.discrepancy_cause
    ) {
        return 'Si no coincidís, anotá la causa o el motivo.'
    }
    return null
}

export function mentalReviewPhase(draft) {
    if (draft?.criticality_agreement || draft?.candidate_agreement) return 'model'
    return 'blind'
}

export function sideToMoveFromFen(fen) {
    const token = String(fen || '').trim().split(/\s+/)[1]
    if (token === 'w') return 'white'
    if (token === 'b') return 'black'
    return null
}

/**
 * @param {object} draft
 * @param {{ pathKey: string, ply: number, fen: string, side: string, targetMove: string, rulesVersion: string, appVersion: string }} position
 */
export function buildMentalReviewPayload(draft, position) {
    return {
        path_key: position.pathKey,
        ply: position.ply,
        fen_before: position.fen,
        side_to_move: position.side,
        target_move: position.targetMove || '',
        rules_version: position.rulesVersion || 'v1',
        app_version: position.appVersion || '',
        blind_judgment: draft.blind_judgment,
        blind_note: String(draft.blind_note || '').trim(),
        human_candidates: String(draft.human_candidates || '').trim(),
        criticality_agreement: draft.criticality_agreement || '',
        candidate_agreement: draft.candidate_agreement || '',
        discrepancy_cause: draft.discrepancy_cause || '',
        discrepancy_note: String(draft.discrepancy_note || '').trim(),
        phase: mentalReviewPhase(draft),
    }
}
