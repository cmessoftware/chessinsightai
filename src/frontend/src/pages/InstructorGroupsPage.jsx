/**
 * LOG-FEAT-07: el instructor crea y arma sus grupos de alumnos.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
    Alert,
    Box,
    Button,
    List,
    ListItem,
    ListItemButton,
    ListItemText,
    Paper,
    TextField,
    Typography,
} from '@mui/material'
import { GroupsOutlined } from '@mui/icons-material'
import { Navigate } from 'react-router-dom'
import { API_BASE_URL } from '../config/api.js'
import { useAuth } from '../hooks/useAuth.js'

function authHeaders(token) {
    return {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
    }
}

export default function InstructorGroupsPage() {
    const { token, user } = useAuth()
    const [groups, setGroups] = useState([])
    const [students, setStudents] = useState([])
    const [selectedId, setSelectedId] = useState(null)
    const [nameDraft, setNameDraft] = useState('')
    const [newName, setNewName] = useState('')
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)
    const [notice, setNotice] = useState(null)

    const load = useCallback(async () => {
        if (!token) return
        try {
            setLoading(true)
            const [groupsRes, studentsRes] = await Promise.all([
                fetch(`${API_BASE_URL}/api/auth/groups`, { headers: authHeaders(token) }),
                fetch(`${API_BASE_URL}/api/auth/instructor/students`, { headers: authHeaders(token) }),
            ])
            if (!groupsRes.ok || !studentsRes.ok) {
                const detail = !groupsRes.ok ? await groupsRes.text() : await studentsRes.text()
                throw new Error(detail || 'No se pudieron leer los grupos')
            }
            const nextGroups = await groupsRes.json()
            setGroups(nextGroups)
            setStudents(await studentsRes.json())
            setError(null)
            setSelectedId((current) => {
                if (nextGroups.some((group) => group.id === current)) return current
                return nextGroups[0]?.id ?? null
            })
        } catch (err) {
            setError(err.message || 'No se pudieron leer los grupos')
        } finally {
            setLoading(false)
        }
    }, [token])

    useEffect(() => {
        load()
    }, [load])

    const selected = groups.find((group) => group.id === selectedId) || null

    useEffect(() => {
        setNameDraft(selected?.name || '')
    }, [selected])

    const memberIds = useMemo(
        () => new Set((selected?.members || []).map((member) => member.id)),
        [selected],
    )
    const outside = students.filter((student) => !memberIds.has(student.id))

    const createGroup = async () => {
        try {
            const res = await fetch(`${API_BASE_URL}/api/auth/groups`, {
                method: 'POST',
                headers: authHeaders(token),
                body: JSON.stringify({ name: newName }),
            })
            if (!res.ok) throw new Error(await res.text())
            const created = await res.json()
            setNewName('')
            setNotice(`Grupo ${created.name} creado.`)
            await load()
            setSelectedId(created.id)
        } catch (err) {
            setError(err.message || 'No se pudo crear el grupo')
        }
    }

    const saveName = async () => {
        if (!selected) return
        try {
            const res = await fetch(`${API_BASE_URL}/api/auth/groups/${selected.id}`, {
                method: 'PATCH',
                headers: authHeaders(token),
                body: JSON.stringify({ name: nameDraft }),
            })
            if (!res.ok) throw new Error(await res.text())
            setNotice('Nombre actualizado.')
            await load()
        } catch (err) {
            setError(err.message || 'No se pudo renombrar el grupo')
        }
    }

    const removeGroup = async () => {
        if (!selected) return
        if (!window.confirm(`¿Eliminar el grupo ${selected.name}?`)) return
        try {
            const res = await fetch(`${API_BASE_URL}/api/auth/groups/${selected.id}`, {
                method: 'DELETE',
                headers: authHeaders(token),
            })
            if (!res.ok) throw new Error(await res.text())
            setNotice(`Grupo ${selected.name} eliminado.`)
            setSelectedId(null)
            await load()
        } catch (err) {
            setError(err.message || 'No se pudo eliminar el grupo')
        }
    }

    const moveUser = async (userId, intoGroup) => {
        if (!selected) return
        const current = (selected.members || []).map((member) => member.id)
        const userIds = intoGroup
            ? [...current, userId]
            : current.filter((id) => id !== userId)
        try {
            const res = await fetch(`${API_BASE_URL}/api/auth/groups/${selected.id}/members`, {
                method: 'PUT',
                headers: authHeaders(token),
                body: JSON.stringify({ user_ids: userIds }),
            })
            if (!res.ok) throw new Error(await res.text())
            await load()
        } catch (err) {
            setError(err.message || 'No se pudo actualizar el grupo')
        }
    }

    if (user?.roles?.includes('admin')) {
        return <Navigate to="/admin/groups" replace />
    }

    if (loading) {
        return (
            <Box display="flex" justifyContent="center" alignItems="center" minHeight={320}>
                <Typography>Cargando grupos…</Typography>
            </Box>
        )
    }

    return (
        <Box sx={{ p: 3 }}>
            <Typography variant="h4" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <GroupsOutlined />
                Grupos de alumnos
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Armás solo tus grupos. Un alumno pertenece a un solo grupo. El rol instructor no abre partidas ni reportes de otros usuarios.
            </Typography>
            {error && (
                <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
                    {error}
                </Alert>
            )}
            {notice && (
                <Alert severity="success" sx={{ mb: 2 }} onClose={() => setNotice(null)}>
                    {notice}
                </Alert>
            )}

            <Box sx={{ display: 'flex', gap: 1, mb: 2, flexWrap: 'wrap' }}>
                <TextField
                    size="small"
                    label="Nuevo grupo"
                    value={newName}
                    onChange={(event) => setNewName(event.target.value)}
                />
                <Button variant="contained" onClick={createGroup} disabled={!newName.trim()}>
                    Crear
                </Button>
            </Box>

            <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                <Paper variant="outlined" sx={{ width: 240, maxWidth: '100%' }}>
                    <List dense>
                        {groups.map((group) => (
                            <ListItemButton
                                key={group.id}
                                selected={group.id === selectedId}
                                onClick={() => setSelectedId(group.id)}
                            >
                                <ListItemText
                                    primary={group.name}
                                    secondary={`${group.members.length} alumnos`}
                                />
                            </ListItemButton>
                        ))}
                        {groups.length === 0 && (
                            <ListItem>
                                <ListItemText primary="Todavía no tenés grupos." />
                            </ListItem>
                        )}
                    </List>
                </Paper>

                {selected && (
                    <Box sx={{ flex: 1, minWidth: 280 }}>
                        <Box sx={{ display: 'flex', gap: 1, mb: 2, flexWrap: 'wrap' }}>
                            <TextField
                                size="small"
                                label="Nombre"
                                value={nameDraft}
                                onChange={(event) => setNameDraft(event.target.value)}
                            />
                            <Button variant="outlined" onClick={saveName} disabled={!nameDraft.trim()}>
                                Guardar nombre
                            </Button>
                            <Button color="error" onClick={removeGroup}>
                                Eliminar
                            </Button>
                        </Box>

                        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                            <Paper variant="outlined" sx={{ flex: 1, minWidth: 240, p: 1 }}>
                                <Typography variant="subtitle2" sx={{ px: 1, py: 0.5 }}>
                                    Alumnos
                                </Typography>
                                <List dense>
                                    {outside.map((student) => (
                                        <ListItem
                                            key={student.id}
                                            secondaryAction={
                                                <Button size="small" onClick={() => moveUser(student.id, true)}>
                                                    Agregar
                                                </Button>
                                            }
                                        >
                                            <ListItemText
                                                primary={student.username}
                                                secondary={
                                                    student.group_name
                                                        ? `En ${student.group_name}`
                                                        : 'Sin grupo'
                                                }
                                            />
                                        </ListItem>
                                    ))}
                                    {outside.length === 0 && (
                                        <ListItem>
                                            <ListItemText primary="No hay más alumnos disponibles." />
                                        </ListItem>
                                    )}
                                </List>
                            </Paper>
                            <Paper variant="outlined" sx={{ flex: 1, minWidth: 240, p: 1 }}>
                                <Typography variant="subtitle2" sx={{ px: 1, py: 0.5 }}>
                                    {selected.name}
                                </Typography>
                                <List dense>
                                    {(selected.members || []).map((member) => (
                                        <ListItem
                                            key={member.id}
                                            secondaryAction={
                                                <Button size="small" onClick={() => moveUser(member.id, false)}>
                                                    Quitar
                                                </Button>
                                            }
                                        >
                                            <ListItemText primary={member.username} secondary={member.email} />
                                        </ListItem>
                                    ))}
                                    {(selected.members || []).length === 0 && (
                                        <ListItem>
                                            <ListItemText primary="Este grupo no tiene alumnos." />
                                        </ListItem>
                                    )}
                                </List>
                            </Paper>
                        </Box>
                    </Box>
                )}
            </Box>
        </Box>
    )
}
