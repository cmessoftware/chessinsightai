/**
 * FEAT-143: Nueva partida puede registrar el nombre del estudio, como Cargar Posición.
 */
import { useEffect, useState } from 'react'
import {
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    TextField,
    Typography,
} from '@mui/material'
import { createBlankCoachGame, listCoachStudies, parseApiDetail } from '../../services/module07Service.js'
import { nextStudyChapterName } from '../../utils/pgnHeaders.js'
import { normalizePositionStudyName } from '../../utils/coachPositionStudyPgn.js'

export default function CoachNewGameDialog({
    open,
    onClose,
    defaultStudyName = '',
    defaultChapterCount = 0,
    onCreated,
}) {
    const [studyName, setStudyName] = useState('')
    const [chapterName, setChapterName] = useState('')
    const [studies, setStudies] = useState([])
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')

    useEffect(() => {
        if (!open) return undefined
        const initialStudy = String(defaultStudyName || '').trim()
        setStudyName(initialStudy)
        setChapterName(initialStudy ? nextStudyChapterName(defaultChapterCount) : '')
        setError('')
        setSaving(false)
        let cancelled = false
        listCoachStudies()
            .then((rows) => {
                if (!cancelled) setStudies(rows || [])
            })
            .catch(() => {
                if (!cancelled) setStudies([])
            })
        return () => {
            cancelled = true
        }
    }, [open, defaultStudyName, defaultChapterCount])

    const applyStudyName = (value) => {
        setStudyName(value)
        const trimmed = String(value || '').trim()
        if (!trimmed) {
            setChapterName('')
            return
        }
        const found = studies.find((study) => study.study_name === trimmed)
        const count = found ? found.chapter_count : defaultStudyName.trim() === trimmed ? defaultChapterCount : 0
        setChapterName(nextStudyChapterName(count))
    }

    const submit = async () => {
        const trimmedStudy = studyName.trim()
        if (trimmedStudy) {
            const nameOk = normalizePositionStudyName(trimmedStudy)
            if (!nameOk.ok) {
                setError(nameOk.error)
                return
            }
        }
        setSaving(true)
        setError('')
        try {
            const game = await createBlankCoachGame(
                trimmedStudy
                    ? {
                          studyName: trimmedStudy,
                          chapterName: chapterName.trim() || nextStudyChapterName(0),
                      }
                    : {},
            )
            onCreated?.(game)
            onClose?.()
        } catch (err) {
            setError(parseApiDetail(err) || 'No se pudo crear la partida.')
        } finally {
            setSaving(false)
        }
    }

    return (
        <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="sm">
            <DialogTitle>Nueva partida</DialogTitle>
            <DialogContent>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    Si indicás un estudio, la partida queda como capítulo. Si lo dejás vacío, se crea
                    una partida suelta.
                </Typography>
                {error ? (
                    <Typography variant="body2" color="error" sx={{ mb: 2 }}>
                        {error}
                    </Typography>
                ) : null}
                <TextField
                    autoFocus
                    fullWidth
                    size="small"
                    label="Nombre del estudio"
                    value={studyName}
                    onChange={(event) => applyStudyName(event.target.value)}
                    helperText="Opcional. Se guarda en StudyName, igual que en Cargar Posición."
                    sx={{ mb: 2 }}
                />
                <TextField
                    fullWidth
                    size="small"
                    label="Nombre del capítulo"
                    value={chapterName}
                    onChange={(event) => setChapterName(event.target.value)}
                    disabled={!studyName.trim()}
                    helperText="Opcional. Si hay estudio y lo dejás vacío, se usa el siguiente capítulo."
                />
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose} disabled={saving}>
                    Cancelar
                </Button>
                <Button variant="contained" onClick={submit} disabled={saving}>
                    {saving ? 'Creando…' : 'Crear'}
                </Button>
            </DialogActions>
        </Dialog>
    )
}
