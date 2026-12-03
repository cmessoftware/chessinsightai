import React, { useEffect, useState } from 'react'
import {
    Alert,
    Box,
    Button,
    Chip,
    List,
    ListItem,
    ListItemText,
    Stack,
    TextField,
    Typography,
} from '@mui/material'
import { pgnMoveTextSx } from '../../utils/coachPgnDisplay.js'
import { ANTI_BLUNDER_LABELS, mentalPhases } from '../../utils/coachMental1600.js'

const MODE_LABEL = {
    fast: 'Rápido (jugada natural)',
    critical: 'Crítico (pausa y cálculo)',
}

const EMPTY_ATTEMPT = { candidates: '', reply: '', choice: '' }

function discrepancyText(codes) {
    const lines = []
    if (codes.includes('board') || codes.includes('side')) {
        lines.push('El tablero no muestra la posición ni el turno de esta decisión.')
    }
    if (codes.includes('cursor')) {
        lines.push('El cursor del PGN no está en la posición de esta decisión.')
    }
    return lines.join(' ')
}

function DecisionContext({ context }) {
    if (!context) return null
    const move = context.targetMoveSan || context.targetMoveUci || '—'
    const uci = context.targetMoveUci && context.targetMoveSan ? ` (${context.targetMoveUci})` : ''
    return (
        <Box sx={{ mb: 1.5 }}>
            <Typography variant="body2">
                Decisión: {context.sideLabel} · {move}
                {uci} · {context.sourceLabel}
            </Typography>
            <Typography
                variant="caption"
                color="text.secondary"
                sx={{ display: 'block', wordBreak: 'break-all' }}
            >
                FEN: {context.fen}
            </Typography>
            {context.discrepancies?.length > 0 ? (
                <Alert severity="warning" sx={{ mt: 1 }}>
                    {discrepancyText(context.discrepancies)}
                </Alert>
            ) : null}
        </Box>
    )
}

function ExerciseBody({ exercise, source, context }) {
    const modeLabel = MODE_LABEL[exercise.mode] || exercise.mode
    return (
        <Box>
            <DecisionContext context={context} />
            <Typography variant="subtitle2" gutterBottom>
                Ejercicio — {modeLabel}, pausa sugerida {exercise.pause_seconds}s
                {source === 'client' ? (
                    <Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                        (análisis local)
                    </Typography>
                ) : null}
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
                Amenaza del rival
            </Typography>
            {exercise.threat?.length > 0 ? (
                <List dense disablePadding sx={{ mb: 1 }}>
                    {exercise.threat.map((line) => (
                        <ListItem key={line} disableGutters sx={{ py: 0 }}>
                            <ListItemText primary={`· ${line}`} primaryTypographyProps={{ variant: 'body2' }} />
                        </ListItem>
                    ))}
                </List>
            ) : (
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    Sin amenaza concreta marcada en esta posición.
                </Typography>
            )}
            {exercise.triggers?.length > 0 ? (
                <Stack direction="row" flexWrap="wrap" gap={0.5} useFlexGap sx={{ mb: 1 }}>
                    {exercise.triggers.map((trigger) => (
                        <Chip
                            key={trigger.code}
                            size="small"
                            label={`${trigger.code}: ${trigger.label_es || trigger.label}`}
                        />
                    ))}
                </Stack>
            ) : null}
            {exercise.notable_reasons?.length > 0 ? (
                <List dense disablePadding>
                    {exercise.notable_reasons.map((reason) => (
                        <ListItem key={reason.kind} disableGutters>
                            <ListItemText
                                primary={`· ${reason.evidence}`}
                                primaryTypographyProps={{ variant: 'body2' }}
                            />
                        </ListItem>
                    ))}
                </List>
            ) : null}
            <Typography variant="caption" color="text.secondary" display="block" gutterBottom sx={{ mt: 1 }}>
                Plan de pensamiento
            </Typography>
            <List dense disablePadding>
                {(exercise.thinking_plan || []).map((step, index) => (
                    <ListItem key={`${step.node_id}-${index}`} disableGutters alignItems="flex-start">
                        <ListItemText
                            primary={`${step.node_id}: ${step.prompt_es}`}
                            secondary={step.phase}
                            primaryTypographyProps={{
                                sx: (theme) => pgnMoveTextSx(theme),
                                variant: 'body2',
                            }}
                        />
                    </ListItem>
                ))}
            </List>
        </Box>
    )
}

function ReviewBody({ review, attempt }) {
    return (
        <Box sx={{ mt: 2 }}>
            <Typography variant="subtitle2" gutterBottom>
                Revisión posterior
            </Typography>
            <Typography variant="body2" sx={{ mb: 1 }}>
                Tu elección: {attempt.choice || '—'}
            </Typography>
            <Typography variant="body2" color="text.secondary">
                Candidatas: {attempt.candidates || '—'}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                Respuesta rival prevista: {attempt.reply || '—'}
            </Typography>
            {review?.played_move_uci ? (
                <Typography variant="body2" sx={{ mb: 1 }}>
                    Continuación de la partida: {review.played_move_uci}
                </Typography>
            ) : (
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    Esta posición no tiene una jugada ya hecha para comparar.
                </Typography>
            )}
            {review?.post_move_review ? (
                <Typography variant="body2" sx={{ mb: 1 }}>
                    {review.post_move_review.label_es}: {review.post_move_review.eval_shift_cp} cp
                </Typography>
            ) : null}
            {review?.anti_blunder_failed?.length > 0 ? (
                <Stack direction="row" flexWrap="wrap" gap={0.5} useFlexGap sx={{ mb: 1 }}>
                    {review.anti_blunder_failed.map((code) => (
                        <Chip
                            key={code}
                            size="small"
                            color="warning"
                            label={`${code}: ${ANTI_BLUNDER_LABELS[code] || code}`}
                        />
                    ))}
                </Stack>
            ) : review?.move_safe ? (
                <Typography variant="body2" color="success.main" sx={{ mb: 1 }}>
                    Chequeo S1–S4: sin alertas sobre la jugada hecha.
                </Typography>
            ) : null}
            {review?.ordered_candidates?.length > 0 ? (
                <Box sx={{ mb: 1 }}>
                    <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
                        Evidencia del motor
                    </Typography>
                    <List dense disablePadding>
                        {review.ordered_candidates.map((row) => (
                            <ListItem key={row.uci} disableGutters>
                                <ListItemText
                                    primary={`${row.category} · ${row.uci}`}
                                    secondary={row.evidence || null}
                                    primaryTypographyProps={{
                                        sx: (theme) => pgnMoveTextSx(theme),
                                        variant: 'body2',
                                    }}
                                />
                            </ListItem>
                        ))}
                    </List>
                </Box>
            ) : null}
        </Box>
    )
}

function Mental1600Body({ assessment, source, context }) {
    const { exercise, review } = mentalPhases(assessment)
    const positionKey = `${assessment.meta?.fen || ''}|${review?.played_move_uci || ''}`
    const [attempt, setAttempt] = useState(EMPTY_ATTEMPT)
    const [revealed, setRevealed] = useState(false)
    const [warning, setWarning] = useState('')

    useEffect(() => {
        setAttempt(EMPTY_ATTEMPT)
        setRevealed(false)
        setWarning('')
    }, [positionKey])

    function reveal() {
        if (!attempt.candidates.trim() || !attempt.choice.trim()) {
            setWarning('Anotá dos o tres candidatas y tu elección antes de ver la continuación.')
            return
        }
        setWarning('')
        setRevealed(true)
    }

    return (
        <Box>
            <ExerciseBody exercise={exercise} source={source} context={context} />
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
                Anotá el plan antes de ver la jugada de la partida y la evaluación.
            </Typography>
            <TextField
                fullWidth
                size="small"
                label="Candidatas"
                placeholder="Hasta tres, con la idea de cada una"
                value={attempt.candidates}
                onChange={(event) => setAttempt((current) => ({ ...current, candidates: event.target.value }))}
                sx={{ mt: 1 }}
                disabled={revealed}
            />
            <TextField
                fullWidth
                size="small"
                label="Mejor respuesta del rival"
                value={attempt.reply}
                onChange={(event) => setAttempt((current) => ({ ...current, reply: event.target.value }))}
                sx={{ mt: 1 }}
                disabled={revealed}
            />
            <TextField
                fullWidth
                size="small"
                multiline
                minRows={2}
                label="Elección y motivo"
                value={attempt.choice}
                onChange={(event) => setAttempt((current) => ({ ...current, choice: event.target.value }))}
                sx={{ mt: 1 }}
                disabled={revealed}
            />
            {warning ? (
                <Typography variant="body2" color="warning.main" sx={{ mt: 1 }}>
                    {warning}
                </Typography>
            ) : null}
            {revealed ? (
                <ReviewBody review={review} attempt={attempt} />
            ) : (
                <Button variant="outlined" size="small" sx={{ mt: 1 }} onClick={reveal}>
                    Ver revisión
                </Button>
            )}
        </Box>
    )
}

/**
 * @param {{
 *   assessment?: object | null,
 *   emptyMessage?: string | null,
 *   source?: 'client' | 'server',
 *   context?: object | null,
 *   concealAssessment?: boolean,
 * }} props
 */
export default function Mental1600Panel({
    assessment,
    emptyMessage,
    source = 'client',
    context = null,
    concealAssessment = false,
}) {
    if (emptyMessage) {
        return (
            <Box sx={{ py: 1 }}>
                <DecisionContext context={context} />
                <Typography variant="body2" color="text.secondary">
                    {emptyMessage}
                </Typography>
            </Box>
        )
    }
    if (!assessment) {
        return (
            <Box sx={{ py: 1 }}>
                <DecisionContext context={context} />
                <Typography variant="body2" color="text.secondary">
                    Seleccioná una jugada en el PGN para ver el plan mental.
                </Typography>
            </Box>
        )
    }
    if (concealAssessment) {
        return (
            <Box sx={{ py: 1 }}>
                <DecisionContext context={context} />
                <Typography variant="body2" color="text.secondary">
                    El modelo queda oculto hasta que anotes el juicio. El motor sigue en la otra pestaña.
                </Typography>
            </Box>
        )
    }
    return <Mental1600Body assessment={assessment} source={source} context={context} />
}
