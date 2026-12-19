import React, { useEffect, useState } from 'react'
import {
    Box,
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    IconButton,
    List,
    ListItemButton,
    Pagination,
    TextField,
    Tooltip,
    Typography,
} from '@mui/material'
import DeleteOutline from '@mui/icons-material/DeleteOutline'
import DragIndicator from '@mui/icons-material/DragIndicator'
import { NavigateBefore, NavigateNext } from '@mui/icons-material'
import { flushCoachStudySave } from '../../utils/coachStudySaveGate.js'
import {
    STUDY_CHAPTER_PAGE_SIZE,
    chapterPageCount,
    chapterPageForIndex,
    chaptersForPage,
    clampChapterPage,
    moveChapterIds,
} from '../../utils/coachStudyChapterOrder.js'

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

export function CoachStudyContext({ study, onRename, onRenameChapter }) {
    const [editingName, setEditingName] = useState(study?.study_name || '')
    const [renameError, setRenameError] = useState('')
    const [saving, setSaving] = useState(false)
    const total = study?.chapters?.length || 0
    const index = study?.index ?? 0
    const chapter = study?.chapters?.[index]
    const title = study?.study_name || ''
    const [chapterDraft, setChapterDraft] = useState(chapter?.chapter_name || '')
    const [chapterError, setChapterError] = useState('')

    useEffect(() => {
        setChapterDraft(chapter?.chapter_name || '')
        setChapterError('')
    }, [chapter?.game_id, chapter?.chapter_name])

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

    const saveChapter = async () => {
        const next = chapterDraft.trim()
        const current = chapter?.chapter_name || ''
        if (!chapter?.game_id || !onRenameChapter || !next || next === current) return
        setSaving(true)
        setChapterError('')
        try {
            await onRenameChapter(chapter.game_id, next)
        } catch (err) {
            setChapterError(err?.message || 'No se pudo renombrar el capítulo.')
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
            <TextField
                size="small"
                label="Capítulo"
                value={chapterDraft}
                placeholder={chapterPositionLabel(index, total)}
                onChange={(event) => setChapterDraft(event.target.value)}
                onBlur={saveChapter}
                disabled={saving || !chapter?.game_id}
                helperText={chapterError || 'El nombre se guarda en ChapterName de este capítulo.'}
                error={Boolean(chapterError)}
            />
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

export function CoachStudyChapterList({
    study,
    onOpen,
    onRenameChapter,
    onDeleteChapter,
    onReorderChapters,
    disabled,
}) {
    const chapters = study?.chapters || []
    const index = study?.index ?? 0
    const [drafts, setDrafts] = useState({})
    const [pendingDelete, setPendingDelete] = useState(null)
    const [busyId, setBusyId] = useState('')
    const [listError, setListError] = useState('')
    const [dragOverId, setDragOverId] = useState('')
    const [page, setPage] = useState(() => chapterPageForIndex(index))
    const pageCount = chapterPageCount(chapters.length)
    const safePage = clampChapterPage(page, chapters.length)
    const visibleChapters = chaptersForPage(chapters, safePage)
    const pageStart = visibleChapters[0]?.chapterIndex ?? 0
    const pageEnd = visibleChapters.length ? visibleChapters[visibleChapters.length - 1].chapterIndex : 0

    useEffect(() => {
        setPage(chapterPageForIndex(index))
    }, [index, chapters.length])

    const saveChapterName = async (chapter, chapterIndex) => {
        const current = chapter.chapter_name || ''
        const next = (drafts[chapter.game_id] ?? current).trim()
        if (!next || next === current || !onRenameChapter) return
        setBusyId(chapter.game_id)
        setListError('')
        try {
            await onRenameChapter(chapter.game_id, next)
            setDrafts((prev) => {
                const copy = { ...prev }
                delete copy[chapter.game_id]
                return copy
            })
        } catch (err) {
            setListError(err?.message || 'No se pudo renombrar el capítulo.')
        } finally {
            setBusyId('')
        }
    }

    const dropChapter = async (fromId, toId) => {
        if (!onReorderChapters || !fromId || fromId === toId) return
        const nextIds = moveChapterIds(
            chapters.map((chapter) => chapter.game_id),
            fromId,
            toId,
        )
        setBusyId(fromId)
        setListError('')
        try {
            await onReorderChapters(nextIds)
        } catch (err) {
            setListError(err?.message || 'No se pudo reordenar los capítulos.')
        } finally {
            setBusyId('')
            setDragOverId('')
        }
    }

    const confirmDelete = async () => {
        if (!pendingDelete || !onDeleteChapter) return
        setBusyId(pendingDelete.game_id)
        setListError('')
        try {
            await onDeleteChapter(pendingDelete.game_id)
            setPendingDelete(null)
        } catch (err) {
            setListError(err?.message || 'No se pudo eliminar el capítulo.')
        } finally {
            setBusyId('')
        }
    }

    return (
        <>
            {listError ? (
                <Typography variant="caption" color="error">
                    {listError}
                </Typography>
            ) : null}
            {chapters.length > STUDY_CHAPTER_PAGE_SIZE ? (
                <Typography variant="caption" color="text.secondary">
                    Capítulos {pageStart + 1}–{pageEnd + 1} de {chapters.length}
                </Typography>
            ) : null}
            <List dense sx={{ overflow: 'auto', py: 0 }}>
                {visibleChapters.map(({ chapter, chapterIndex }) => {
                    const label = chapter.chapter_name || `Capítulo ${chapterIndex + 1}`
                    const value = drafts[chapter.game_id] ?? chapter.chapter_name ?? ''
                    return (
                        <Box
                            key={chapter.game_id}
                            onDragOver={(event) => {
                                if (!onReorderChapters || disabled) return
                                event.preventDefault()
                                setDragOverId(chapter.game_id)
                            }}
                            onDrop={(event) => {
                                event.preventDefault()
                                const fromId = event.dataTransfer.getData('text/plain')
                                dropChapter(fromId, chapter.game_id)
                            }}
                            sx={{
                                display: 'flex',
                                alignItems: 'flex-start',
                                gap: 0.5,
                                py: 0.5,
                                outline: dragOverId === chapter.game_id ? '1px solid' : 'none',
                                outlineColor: 'primary.main',
                            }}
                        >
                            <Tooltip title="Arrastrar para reordenar">
                                <Box
                                    component="span"
                                    role="button"
                                    tabIndex={disabled ? -1 : 0}
                                    draggable={!disabled && Boolean(onReorderChapters)}
                                    aria-label={`Reordenar ${label}`}
                                    onDragStart={(event) => {
                                        event.dataTransfer.setData('text/plain', chapter.game_id)
                                        event.dataTransfer.effectAllowed = 'move'
                                    }}
                                    onDragEnd={() => setDragOverId('')}
                                    sx={{
                                        display: 'inline-flex',
                                        mt: 1,
                                        cursor: disabled ? 'default' : 'grab',
                                        color: 'text.disabled',
                                    }}
                                >
                                    <DragIndicator fontSize="small" />
                                </Box>
                            </Tooltip>
                            <ListItemButton
                                selected={chapterIndex === index}
                                disabled={disabled || busyId === chapter.game_id}
                                onClick={() => onOpen(chapter.game_id)}
                                sx={{ flex: 1, alignItems: 'flex-start' }}
                            >
                                <TextField
                                    size="small"
                                    fullWidth
                                    label={chapterPositionLabel(chapterIndex, chapters.length)}
                                    value={value}
                                    placeholder={label}
                                    disabled={disabled || busyId === chapter.game_id}
                                    onClick={(event) => event.stopPropagation()}
                                    onChange={(event) =>
                                        setDrafts((prev) => ({
                                            ...prev,
                                            [chapter.game_id]: event.target.value,
                                        }))
                                    }
                                    onBlur={() => saveChapterName(chapter, chapterIndex)}
                                    onKeyDown={(event) => {
                                        if (event.key === 'Enter') {
                                            event.preventDefault()
                                            event.currentTarget.blur()
                                        }
                                    }}
                                />
                            </ListItemButton>
                            <Tooltip title="Eliminar capítulo">
                                <span>
                                    <IconButton
                                        size="small"
                                        aria-label={`Eliminar ${label}`}
                                        disabled={disabled || busyId === chapter.game_id}
                                        onClick={() =>
                                            setPendingDelete({
                                                game_id: chapter.game_id,
                                                label,
                                            })
                                        }
                                    >
                                        <DeleteOutline fontSize="small" />
                                    </IconButton>
                                </span>
                            </Tooltip>
                        </Box>
                    )
                })}
            </List>
            {pageCount > 1 ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', mt: 1 }}>
                    <Pagination
                        count={pageCount}
                        page={safePage}
                        onChange={(_event, nextPage) => setPage(nextPage)}
                        color="primary"
                        size="small"
                        aria-label="Páginas de capítulos"
                    />
                </Box>
            ) : null}
            <Dialog
                open={Boolean(pendingDelete)}
                onClose={() => setPendingDelete(null)}
                maxWidth="xs"
                fullWidth
            >
                <DialogTitle>Eliminar capítulo</DialogTitle>
                <DialogContent>
                    <Typography variant="body2">
                        Se elimina <strong>{pendingDelete?.label}</strong> del estudio y la partida
                        sale de la lista de Partidas. No se puede deshacer.
                    </Typography>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setPendingDelete(null)}>Cancelar</Button>
                    <Button color="error" variant="contained" onClick={confirmDelete}>
                        Eliminar capítulo
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    )
}
