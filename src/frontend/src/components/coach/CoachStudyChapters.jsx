import React, { useState } from 'react'
import {
    Box,
    IconButton,
    List,
    ListItemButton,
    ListItemText,
    TextField,
    Tooltip,
    Typography,
} from '@mui/material'
import { NavigateBefore, NavigateNext } from '@mui/icons-material'
import { flushCoachStudySave } from '../../utils/coachStudySaveGate.js'

export function chapterPositionLabel(index, total) {
    if (!total) return ''
    return `Capítulo ${index + 1} / ${total}`
}

export async function openStudyChapter(navigate, chapterId, locationState) {
    const saved = await flushCoachStudySave()
    if (!saved.ok) return saved
    navigate(`/coach/games/${chapterId}/analysis`, { state: locationState || {} })
    return { ok: true }
}

export function CoachStudyContext({ study, onRename }) {
    const [editingName, setEditingName] = useState(study?.study_name || '')
    const [renameError, setRenameError] = useState('')
    const [saving, setSaving] = useState(false)
    const total = study?.chapters?.length || 0
    const index = study?.index ?? 0
    const chapter = study?.chapters?.[index]
    const title = study?.study_name || ''

    const saveName = async () => {
        const next = editingName.trim()
        if (!next || next === title) return
        setSaving(true)
        setRenameError('')
        try {
            await onRename(next)
        } catch (err) {
            setRenameError(err?.message || 'No se pudo renombrar el estudio.')
        } finally {
            setSaving(false)
        }
    }

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, minWidth: 0 }}>
            <TextField
                size="small"
                label="Estudio"
                value={editingName}
                onChange={(event) => setEditingName(event.target.value)}
                onBlur={saveName}
                disabled={saving}
                helperText={renameError || 'El nombre se guarda en StudyName de cada capítulo.'}
                error={Boolean(renameError)}
            />
            {study?.description ? (
                <Typography variant="body2" color="text.secondary">
                    {study.description}
                </Typography>
            ) : null}
            {chapter?.chapter_name ? (
                <Typography variant="body2">{chapter.chapter_name}</Typography>
            ) : null}
            <Typography variant="caption" color="text.secondary">
                {chapterPositionLabel(index, total)}
            </Typography>
        </Box>
    )
}

export function CoachStudyChapterButtons({ study, onPrevious, onNext, disabled }) {
    const total = study?.chapters?.length || 0
    const index = study?.index ?? 0
    return (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Tooltip title="Capítulo anterior">
                <span>
                    <IconButton
                        size="small"
                        aria-label="Capítulo anterior"
                        onClick={onPrevious}
                        disabled={disabled || index <= 0}
                    >
                        <NavigateBefore />
                    </IconButton>
                </span>
            </Tooltip>
            <Typography variant="caption" sx={{ minWidth: 96, textAlign: 'center' }}>
                {chapterPositionLabel(index, total)}
            </Typography>
            <Tooltip title="Capítulo siguiente">
                <span>
                    <IconButton
                        size="small"
                        aria-label="Capítulo siguiente"
                        onClick={onNext}
                        disabled={disabled || total === 0 || index >= total - 1}
                    >
                        <NavigateNext />
                    </IconButton>
                </span>
            </Tooltip>
        </Box>
    )
}

export function CoachStudyChapterList({ study, onOpen, disabled }) {
    const chapters = study?.chapters || []
    const index = study?.index ?? 0
    return (
        <List dense sx={{ overflow: 'auto', py: 0 }}>
            {chapters.map((chapter, chapterIndex) => (
                <ListItemButton
                    key={chapter.game_id}
                    selected={chapterIndex === index}
                    disabled={disabled}
                    onClick={() => onOpen(chapter.game_id)}
                >
                    <ListItemText
                        primary={chapter.chapter_name || `Capítulo ${chapterIndex + 1}`}
                        secondary={chapterPositionLabel(chapterIndex, chapters.length)}
                    />
                </ListItemButton>
            ))}
        </List>
    )
}
