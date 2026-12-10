import React, { useEffect, useState } from 'react'
import { Alert, Box, Button, TextField, Typography } from '@mui/material'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { patchCoachGameExternalReferences, parseApiDetail } from '../../services/module07Service.js'
import { safeReferenceHref } from '../../utils/externalReferenceHref.js'

function ReferenceLink({ href, children }) {
    const safe = safeReferenceHref(href)
    if (!safe) return <span>{children}</span>
    return (
        <a href={safe} target="_blank" rel="noopener noreferrer">
            {children}
        </a>
    )
}

/** FEAT-107: formatted external references for one analysis game. */
export default function CoachExternalReferences({ gameId, value, onUpdated }) {
    const [draft, setDraft] = useState(value || '')
    const [editing, setEditing] = useState(false)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState(null)
    const [saved, setSaved] = useState(false)

    useEffect(() => {
        setDraft(value || '')
        setEditing(!(value || '').trim())
        setSaved(false)
        setError(null)
    }, [gameId, value])

    const save = async () => {
        if (!gameId) return
        setSaving(true)
        setError(null)
        setSaved(false)
        try {
            const updated = await patchCoachGameExternalReferences(gameId, draft)
            onUpdated?.(updated)
            setEditing(false)
            setSaved(true)
        } catch (err) {
            setError(parseApiDetail(err))
        } finally {
            setSaving(false)
        }
    }

    if (!gameId) {
        return (
            <Typography variant="body2" color="text.secondary">
                Guardá la posición en Partidas para anotar referencias.
            </Typography>
        )
    }

    return (
        <Box>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                Notas y enlaces de esta partida. Markdown: [texto](https://…).
            </Typography>
            {error && (
                <Alert severity="error" sx={{ mb: 1 }}>
                    {error}
                </Alert>
            )}
            {editing ? (
                <TextField
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    multiline
                    minRows={6}
                    fullWidth
                    placeholder={'[Libro](https://ejemplo.com)\nIdea de la variante.'}
                    inputProps={{ 'aria-label': 'Referencias externas' }}
                />
            ) : (
                <Box
                    sx={{
                        '& p': { my: 0.5 },
                        '& a': { color: 'primary.main' },
                        '& ul': { pl: 3 },
                    }}
                >
                    {(draft || '').trim() ? (
                        <ReactMarkdown remarkPlugins={[remarkGfm]} components={{ a: ReferenceLink }}>
                            {draft}
                        </ReactMarkdown>
                    ) : (
                        <Typography variant="body2" color="text.secondary">
                            Todavía no hay referencias.
                        </Typography>
                    )}
                </Box>
            )}
            <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                {editing ? (
                    <Button size="small" variant="contained" onClick={save} disabled={saving}>
                        {saving ? 'Guardando…' : 'Guardar'}
                    </Button>
                ) : (
                    <Button size="small" variant="outlined" onClick={() => setEditing(true)}>
                        Editar
                    </Button>
                )}
                {saved && !editing && (
                    <Typography variant="caption" color="text.secondary" sx={{ alignSelf: 'center' }}>
                        Guardado
                    </Typography>
                )}
            </Box>
        </Box>
    )
}
