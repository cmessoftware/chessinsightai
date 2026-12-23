import React, { useEffect, useMemo, useState } from 'react'
import {
    Alert,
    Box,
    Button,
    Card,
    CardActionArea,
    CardActions,
    CircularProgress,
    Grid,
    Stack,
    TextField,
    Typography,
} from '@mui/material'
import { useNavigate } from 'react-router-dom'
import { listCoachStudies, parseApiDetail } from '../services/module07Service.js'
import { filterCoachStudies } from '../utils/coachStudyFilters.js'
import { useAuth } from '../hooks/useAuth.js'
import InstructorExportDialog from '../components/coach/InstructorExportDialog.jsx'

function chapterCountLabel(count) {
    const total = Number(count) || 0
    return total === 1 ? '1 capítulo' : `${total} capítulos`
}

export default function CoachEstudiosPage() {
    const navigate = useNavigate()
    const { user } = useAuth()
    const isInstructor = Boolean(user?.roles?.includes('instructor'))
    const [studies, setStudies] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [notice, setNotice] = useState('')
    const [name, setName] = useState('')
    const [chapterMin, setChapterMin] = useState('')
    const [chapterMax, setChapterMax] = useState('')
    const [exportStudy, setExportStudy] = useState('')

    useEffect(() => {
        let cancelled = false
        listCoachStudies()
            .then((rows) => {
                if (!cancelled) setStudies(rows)
            })
            .catch((err) => {
                if (!cancelled) setError(parseApiDetail(err))
            })
            .finally(() => {
                if (!cancelled) setLoading(false)
            })
        return () => {
            cancelled = true
        }
    }, [])

    const visible = useMemo(
        () => filterCoachStudies(studies, { name, chapterMin, chapterMax }),
        [studies, name, chapterMin, chapterMax],
    )
    const nameHint = name.trim().length > 0 && name.trim().length < 3 ? 'Mínimo 3 caracteres.' : ' '

    return (
        <Box>
            <Typography variant="h5" gutterBottom>
                Estudios
            </Typography>
            {error ? (
                <Alert severity="error" sx={{ mb: 2 }}>
                    {error}
                </Alert>
            ) : null}
            {notice ? (
                <Alert severity="success" sx={{ mb: 2 }} onClose={() => setNotice('')}>
                    {notice}
                </Alert>
            ) : null}
            {loading ? <CircularProgress size={24} /> : null}
            {!loading && studies.length === 0 ? (
                <Typography color="text.secondary">No hay estudios cargados.</Typography>
            ) : null}
            {!loading && studies.length > 0 ? (
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2, alignItems: 'flex-start' }}>
                    <TextField
                        label="Nombre del estudio"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        size="small"
                        fullWidth
                        helperText={nameHint}
                    />
                    <TextField
                        label="Mínimo"
                        value={chapterMin}
                        onChange={(event) => setChapterMin(event.target.value)}
                        size="small"
                        inputMode="numeric"
                        sx={{ width: { xs: '100%', sm: 140 } }}
                        helperText="capítulos"
                    />
                    <TextField
                        label="Máximo"
                        value={chapterMax}
                        onChange={(event) => setChapterMax(event.target.value)}
                        size="small"
                        inputMode="numeric"
                        sx={{ width: { xs: '100%', sm: 140 } }}
                        helperText="capítulos"
                    />
                </Stack>
            ) : null}
            {!loading && studies.length > 0 && visible.length === 0 ? (
                <Typography color="text.secondary">Ningún estudio coincide con la búsqueda.</Typography>
            ) : null}
            <Grid container spacing={2}>
                {visible.map((study) => (
                    <Grid key={study.study_name} size={{ xs: 12, sm: 6, md: 4 }}>
                        <Card variant="outlined" sx={{ height: '100%' }}>
                            <CardActionArea
                                sx={{ height: '100%', alignItems: 'stretch', p: 2 }}
                                onClick={() =>
                                    navigate(`/coach/games/${study.first_game_id}/analysis`, {
                                        state: { returnTo: '/coach/estudios' },
                                    })
                                }
                            >
                                <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                                    {study.study_name}
                                </Typography>
                                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                                    {chapterCountLabel(study.chapter_count)}
                                </Typography>
                            </CardActionArea>
                            {isInstructor ? (
                                <CardActions>
                                    <Button
                                        size="small"
                                        onClick={() => setExportStudy(study.study_name)}
                                    >
                                        Enviar a alumnos
                                    </Button>
                                </CardActions>
                            ) : null}
                        </Card>
                    </Grid>
                ))}
            </Grid>
            <InstructorExportDialog
                open={Boolean(exportStudy)}
                onClose={() => setExportStudy('')}
                studyName={exportStudy}
                onExported={(result) =>
                    setNotice(
                        `Estudio enviado a ${result.students} alumno(s): ${result.games} capítulo(s).`,
                    )
                }
            />
        </Box>
    )
}
