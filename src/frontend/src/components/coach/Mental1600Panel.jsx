import React from 'react'
import { Alert, Box, Chip, List, ListItem, ListItemText, Stack, Typography } from '@mui/material'
import { pgnMoveTextSx } from '../../utils/coachPgnDisplay.js'
import { ANTI_BLUNDER_LABELS } from '../../utils/coachMental1600.js'

const MODE_LABEL = {
    fast: 'Rápido (jugada natural)',
    critical: 'Crítico (pausa y cálculo)',
}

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
    const uci =
        context.targetMoveUci && context.targetMoveSan ? ` (${context.targetMoveUci})` : ''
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

/**
 * @param {{
 *   assessment?: object | null,
 *   emptyMessage?: string | null,
 *   source?: 'client' | 'server',
 *   context?: object | null,
 * }} props
 */
export default function Mental1600Panel({ assessment, emptyMessage, source = 'client', context = null }) {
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

    const modeLabel = MODE_LABEL[assessment.mode] || assessment.mode

    return (
        <Box>
            <DecisionContext context={context} />
            <Typography variant="subtitle2" gutterBottom>
                Modo: {modeLabel} — pausa sugerida: {assessment.pause_seconds}s
                {source === 'client' ? (
                    <Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                        (análisis local)
                    </Typography>
                ) : null}
            </Typography>

            {assessment.triggers?.length > 0 ? (
                <Box sx={{ mb: 2 }}>
                    <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
                        Disparadores (fijate en esto)
                    </Typography>
                    <Stack direction="row" flexWrap="wrap" gap={0.5} useFlexGap>
                        {assessment.triggers.map((t) => (
                            <Chip key={t.code} size="small" label={`${t.code}: ${t.label_es || t.label}`} />
                        ))}
                    </Stack>
                    <List dense disablePadding sx={{ mt: 1 }}>
                        {assessment.triggers.flatMap((t) =>
                            (t.evidence || []).map((line, i) => (
                                <ListItem key={`${t.code}-${i}`} disableGutters sx={{ py: 0 }}>
                                    <ListItemText
                                        primaryTypographyProps={{ variant: 'body2' }}
                                        primary={`· ${line}`}
                                    />
                                </ListItem>
                            )),
                        )}
                    </List>
                </Box>
            ) : assessment.mode === 'fast' ? (
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    Sin alertas tácticas fuertes: priorizá el plan rápido (C → C1).
                </Typography>
            ) : null}

            {assessment.notable_reasons?.length > 0 ? (
                <Box sx={{ mb: 2 }}>
                    <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
                        Momento notable
                    </Typography>
                    <List dense disablePadding>
                        {assessment.notable_reasons.map((n) => (
                            <ListItem key={n.kind} disableGutters>
                                <ListItemText primary={`· ${n.evidence}`} primaryTypographyProps={{ variant: 'body2' }} />
                            </ListItem>
                        ))}
                    </List>
                </Box>
            ) : null}

            {assessment.anti_blunder_failed?.length > 0 ? (
                <Box sx={{ mb: 2 }}>
                    <Typography variant="caption" color="error" display="block" gutterBottom>
                        Anti-blunder (jugada hecha)
                    </Typography>
                    <Stack direction="row" flexWrap="wrap" gap={0.5} useFlexGap>
                        {assessment.anti_blunder_failed.map((code) => (
                            <Chip key={code} size="small" color="warning" label={`${code}: ${ANTI_BLUNDER_LABELS[code] || code}`} />
                        ))}
                    </Stack>
                </Box>
            ) : assessment.meta?.move_safe === true ? (
                <Typography variant="body2" color="success.main" sx={{ mb: 2 }}>
                    Chequeo S1–S4: sin alertas sobre la jugada hecha.
                </Typography>
            ) : null}

            {assessment.meta?.ordered_candidates?.length > 0 ? (
                <Box sx={{ mb: 2 }}>
                    <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
                        Candidatas motor (D1–D5)
                    </Typography>
                    <List dense disablePadding>
                        {assessment.meta.ordered_candidates.map((row) => (
                            <ListItem key={row.uci} disableGutters>
                                <ListItemText
                                    primary={`${row.category} · ${row.uci}`}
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

            <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
                Plan de pensamiento
            </Typography>
            <List dense disablePadding>
                {(assessment.thinking_plan || []).map((step, i) => (
                    <ListItem key={`${step.node_id}-${i}`} disableGutters alignItems="flex-start">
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
