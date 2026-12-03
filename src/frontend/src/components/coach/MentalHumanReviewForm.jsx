import React, { useEffect, useMemo, useState } from 'react'
import {
    Alert,
    Box,
    Button,
    Checkbox,
    FormControlLabel,
    MenuItem,
    TextField,
    Typography,
} from '@mui/material'
import { listMentalReviews, parseApiDetail, saveMentalReview } from '../../services/module07Service.js'
import {
    AGREEMENTS,
    BLIND_JUDGMENTS,
    DISCREPANCY_CAUSES,
    buildMentalReviewPayload,
    emptyMentalReviewDraft,
    mentalReviewPhase,
    mentalReviewSaveError,
} from '../../utils/mentalHumanReview.js'

const JUDGMENT_LABEL = Object.fromEntries(BLIND_JUDGMENTS.map((item) => [item.value, item.label]))

function reviewLine(row) {
    const judgment = JUDGMENT_LABEL[row.blind_judgment] || row.blind_judgment
    const compared =
        row.phase === 'model'
            ? ` · criticidad ${row.criticality_agreement || 'sin comparar'}`
            : ' · juicio previo'
    return `${judgment}${compared} · ${row.blind_note}`
}

/**
 * @param {{
 *   gameId?: string | null,
 *   position?: object | null,
 *   concealModel?: boolean,
 *   onConcealModel?: (value: boolean) => void,
 * }} props
 */
export default function MentalHumanReviewForm({
    gameId = null,
    position = null,
    concealModel = false,
    onConcealModel,
}) {
    const [draft, setDraft] = useState(emptyMentalReviewDraft)
    const [reviews, setReviews] = useState([])
    const [error, setError] = useState('')
    const [saving, setSaving] = useState(false)

    useEffect(() => {
        if (!gameId) {
            setReviews([])
            return undefined
        }
        let cancelled = false
        listMentalReviews(gameId)
            .then((rows) => {
                if (!cancelled) setReviews(rows)
            })
            .catch(() => {
                if (!cancelled) setReviews([])
            })
        return () => {
            cancelled = true
        }
    }, [gameId])

    const forPosition = useMemo(
        () => reviews.filter((row) => row.path_key === position?.pathKey && row.fen_before === position?.fen),
        [position?.fen, position?.pathKey, reviews],
    )

    function setField(name, value) {
        setDraft((current) => ({ ...current, [name]: value }))
    }

    async function save() {
        const validation = mentalReviewSaveError(draft)
        if (validation) {
            setError(validation)
            return
        }
        if (!gameId || !position) return
        setSaving(true)
        setError('')
        try {
            const saved = await saveMentalReview(gameId, buildMentalReviewPayload(draft, position))
            setReviews((current) => [saved, ...current.filter((row) => row.id !== saved.id)])
            setDraft(emptyMentalReviewDraft())
            if (mentalReviewPhase(draft) === 'blind') onConcealModel?.(false)
        } catch (err) {
            setError(parseApiDetail(err) || 'No se pudo guardar la revisión.')
        } finally {
            setSaving(false)
        }
    }

    if (!gameId) {
        return (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                Guardá la partida para conservar notas de revisión.
            </Typography>
        )
    }
    if (!position) {
        return (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                Elegí una jugada para anotar el juicio sobre la posición anterior.
            </Typography>
        )
    }

    return (
        <Box sx={{ mt: 2 }}>
            <Typography variant="subtitle2" gutterBottom>
                Revisión humana
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
                Primero el juicio, sin tratarlo como corrección del modelo. La nota queda con la FEN{' '}
                {position.fen.split(' ')[1] === 'b' ? 'de negras' : 'de blancas'}, la jugada {position.targetMove} y
                las reglas {position.rulesVersion}. La opinión de un revisor no es una verdad universal.
            </Typography>
            <FormControlLabel
                control={
                    <Checkbox
                        size="small"
                        checked={concealModel}
                        onChange={(event) => onConcealModel?.(event.target.checked)}
                    />
                }
                label="Ocultar el modelo hasta anotar el juicio"
            />
            <TextField
                select
                fullWidth
                size="small"
                label="Juicio"
                value={draft.blind_judgment}
                onChange={(event) => setField('blind_judgment', event.target.value)}
                sx={{ mt: 1 }}
            >
                {BLIND_JUDGMENTS.map((item) => (
                    <MenuItem key={item.value} value={item.value}>
                        {item.label}
                    </MenuItem>
                ))}
            </TextField>
            <TextField
                fullWidth
                size="small"
                multiline
                minRows={2}
                label="Motivo"
                value={draft.blind_note}
                onChange={(event) => setField('blind_note', event.target.value)}
                sx={{ mt: 1 }}
            />
            <TextField
                fullWidth
                size="small"
                label="Candidatas humanas"
                placeholder="SAN y la respuesta rival que habría que calcular"
                value={draft.human_candidates}
                onChange={(event) => setField('human_candidates', event.target.value)}
                sx={{ mt: 1 }}
            />
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1.5 }}>
                Después de ver el modelo, podés comparar. El motor se mira en la pestaña Motor.
            </Typography>
            <TextField
                select
                fullWidth
                size="small"
                label="Criticidad del modelo"
                value={draft.criticality_agreement}
                onChange={(event) => setField('criticality_agreement', event.target.value)}
                sx={{ mt: 1 }}
            >
                {AGREEMENTS.map((item) => (
                    <MenuItem key={item.value || 'none'} value={item.value}>
                        {item.label}
                    </MenuItem>
                ))}
            </TextField>
            <TextField
                select
                fullWidth
                size="small"
                label="Candidatas del modelo"
                value={draft.candidate_agreement}
                onChange={(event) => setField('candidate_agreement', event.target.value)}
                sx={{ mt: 1 }}
            >
                {AGREEMENTS.map((item) => (
                    <MenuItem key={`c-${item.value || 'none'}`} value={item.value}>
                        {item.label}
                    </MenuItem>
                ))}
            </TextField>
            <TextField
                select
                fullWidth
                size="small"
                label="Causa del desacuerdo"
                value={draft.discrepancy_cause}
                onChange={(event) => setField('discrepancy_cause', event.target.value)}
                sx={{ mt: 1 }}
            >
                {DISCREPANCY_CAUSES.map((item) => (
                    <MenuItem key={`cause-${item.value || 'none'}`} value={item.value}>
                        {item.label}
                    </MenuItem>
                ))}
            </TextField>
            <TextField
                fullWidth
                size="small"
                multiline
                minRows={2}
                label="Nota del desacuerdo"
                value={draft.discrepancy_note}
                onChange={(event) => setField('discrepancy_note', event.target.value)}
                sx={{ mt: 1 }}
            />
            {error ? (
                <Alert severity="warning" sx={{ mt: 1 }}>
                    {error}
                </Alert>
            ) : null}
            <Button variant="outlined" size="small" sx={{ mt: 1 }} disabled={saving} onClick={save}>
                Guardar revisión
            </Button>
            {forPosition.length > 0 ? (
                <Box sx={{ mt: 1.5 }}>
                    {forPosition.map((row) => (
                        <Typography key={row.id} variant="body2" color="text.secondary">
                            {reviewLine(row)}
                        </Typography>
                    ))}
                </Box>
            ) : null}
        </Box>
    )
}
