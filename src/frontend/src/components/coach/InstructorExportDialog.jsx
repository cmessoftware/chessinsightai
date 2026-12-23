/**
 * EX-FEAT-01: el instructor envía partidas o un estudio a alumnos o grupos asignados.
 */
import { useEffect, useState } from 'react'
import {
    Alert,
    Button,
    Checkbox,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    FormControlLabel,
    FormGroup,
    Typography,
} from '@mui/material'
import {
    exportInstructorMaterial,
    listInstructorExportTargets,
    parseApiDetail,
} from '../../services/module07Service.js'

export default function InstructorExportDialog({
    open,
    onClose,
    gameIds = [],
    studyName = '',
    onExported,
}) {
    const [groups, setGroups] = useState([])
    const [students, setStudents] = useState([])
    const [groupIds, setGroupIds] = useState([])
    const [studentIds, setStudentIds] = useState([])
    const [loading, setLoading] = useState(false)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')

    useEffect(() => {
        if (!open) return undefined
        let cancelled = false
        setLoading(true)
        setError('')
        setGroupIds([])
        setStudentIds([])
        listInstructorExportTargets()
            .then((data) => {
                if (cancelled) return
                setGroups(data.groups || [])
                setStudents(data.students || [])
            })
            .catch((err) => {
                if (!cancelled) setError(parseApiDetail(err) || 'No se pudieron leer los alumnos.')
            })
            .finally(() => {
                if (!cancelled) setLoading(false)
            })
        return () => {
            cancelled = true
        }
    }, [open])

    const toggle = (list, setList, id) => {
        setList(list.includes(id) ? list.filter((item) => item !== id) : [...list, id])
    }

    const submit = async () => {
        setSaving(true)
        setError('')
        try {
            const result = await exportInstructorMaterial({
                game_ids: gameIds,
                study_name: studyName || null,
                student_ids: studentIds,
                group_ids: groupIds,
            })
            onExported?.(result)
            onClose?.()
        } catch (err) {
            setError(parseApiDetail(err) || 'No se pudo enviar el material.')
        } finally {
            setSaving(false)
        }
    }

    const materialLabel = studyName
        ? `estudio ${studyName}`
        : `${gameIds.length} partida(s)`

    return (
        <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
            <DialogTitle>Enviar a alumnos</DialogTitle>
            <DialogContent>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    Se copia {materialLabel} a la biblioteca de cada alumno. El original tuyo no cambia.
                </Typography>
                {error ? (
                    <Alert severity="error" sx={{ mb: 2 }}>
                        {error}
                    </Alert>
                ) : null}
                {loading ? <Typography>Cargando alumnos…</Typography> : null}
                {!loading && groups.length === 0 && students.length === 0 ? (
                    <Typography color="text.secondary">
                        Todavía no tenés alumnos asignados en tus grupos.
                    </Typography>
                ) : null}
                {groups.length > 0 ? (
                    <>
                        <Typography variant="subtitle2">Grupos</Typography>
                        <FormGroup sx={{ mb: 2 }}>
                            {groups.map((group) => (
                                <FormControlLabel
                                    key={group.id}
                                    control={
                                        <Checkbox
                                            checked={groupIds.includes(group.id)}
                                            onChange={() => toggle(groupIds, setGroupIds, group.id)}
                                        />
                                    }
                                    label={group.name}
                                />
                            ))}
                        </FormGroup>
                    </>
                ) : null}
                {students.length > 0 ? (
                    <>
                        <Typography variant="subtitle2">Alumnos</Typography>
                        <FormGroup>
                            {students.map((student) => (
                                <FormControlLabel
                                    key={student.id}
                                    control={
                                        <Checkbox
                                            checked={studentIds.includes(student.id)}
                                            onChange={() => toggle(studentIds, setStudentIds, student.id)}
                                        />
                                    }
                                    label={
                                        student.group_name
                                            ? `${student.username} · ${student.group_name}`
                                            : student.username
                                    }
                                />
                            ))}
                        </FormGroup>
                    </>
                ) : null}
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose}>Cancelar</Button>
                <Button
                    variant="contained"
                    onClick={submit}
                    disabled={saving || loading || (groupIds.length === 0 && studentIds.length === 0)}
                >
                    {saving ? 'Enviando…' : 'Enviar'}
                </Button>
            </DialogActions>
        </Dialog>
    )
}
