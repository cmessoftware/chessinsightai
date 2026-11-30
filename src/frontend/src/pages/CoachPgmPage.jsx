import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import {
    Alert,
    Box,
    Chip,
    CircularProgress,
    FormControl,
    InputLabel,
    MenuItem,
    Select,
    Stack,
    Table,
    TableBody,
    TableCell,
    TableHead,
    TablePagination,
    TableRow,
    Typography,
} from '@mui/material'
import { CoachPageLayout } from '../components/coach/CoachSubNav.jsx'
import { formatCoachDatePlayed } from '../utils/coachGameDisplay.js'
import {
    PGM_GAMES_PAGE_SIZE,
    fetchPgmMentorGames,
    fetchPgmMentors,
} from '../services/pgmService.js'

const paginationLabelRows = ({ from, to, count }) =>
    `${from}-${to} de ${count !== -1 ? count : `más de ${to}`}`

const GM_COLOR_OPTIONS = [
    { value: '', label: 'Todos los bandos' },
    { value: 'white', label: 'Solo blancas del GM' },
    { value: 'black', label: 'Solo negras del GM' },
]

function gmColorLabel(gmColor) {
    if (gmColor === 'white') return 'Blancas'
    if (gmColor === 'black') return 'Negras'
    return '—'
}

export default function CoachPgmPage() {
    const [mentors, setMentors] = useState([])
    const [selectedSlug, setSelectedSlug] = useState('')
    const [gmColor, setGmColor] = useState('')
    const [gamesPayload, setGamesPayload] = useState(null)
    const [loadingMentors, setLoadingMentors] = useState(true)
    const [loadingGames, setLoadingGames] = useState(false)
    const [error, setError] = useState('')
    const [gamesPage, setGamesPage] = useState(0)

    const loadMentors = useCallback(async () => {
        setLoadingMentors(true)
        setError('')
        try {
            const items = await fetchPgmMentors()
            setMentors(items)
            if (items.length) {
                setSelectedSlug((prev) => prev || items[0].slug)
            }
        } catch (err) {
            setError(err.message || 'No se pudo cargar el catálogo PGM.')
        } finally {
            setLoadingMentors(false)
        }
    }, [])

    useEffect(() => {
        loadMentors()
    }, [loadMentors])

    const selectedMentor = useMemo(
        () => mentors.find((m) => m.slug === selectedSlug) ?? null,
        [mentors, selectedSlug],
    )

    useEffect(() => {
        setGamesPage(0)
    }, [selectedSlug, gmColor])

    useEffect(() => {
        if (!selectedSlug) {
            setGamesPayload(null)
            return
        }
        let cancelled = false
        ;(async () => {
            setLoadingGames(true)
            setError('')
            try {
                const query = {
                    limit: PGM_GAMES_PAGE_SIZE,
                    offset: gamesPage * PGM_GAMES_PAGE_SIZE,
                }
                if (gmColor) query.gm_color = gmColor
                const data = await fetchPgmMentorGames(selectedSlug, query)
                if (!cancelled) setGamesPayload(data)
            } catch (err) {
                if (!cancelled) setError(err.message || 'No se pudieron listar las partidas.')
            } finally {
                if (!cancelled) setLoadingGames(false)
            }
        })()
        return () => {
            cancelled = true
        }
    }, [selectedSlug, gmColor, gamesPage])

    const gameRows = gamesPayload?.items ?? []
    const gamesTotal = gamesPayload?.total ?? 0

    return (
        <CoachPageLayout>
            <Typography variant="h5" gutterBottom>
                Jugar como gran maestro
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Biblioteca compartida PGN Mentor. Elegí un gran maestro y abrí una partida en el
                análisis Coach (modo «jugar como el GM» en ítems siguientes del roadmap).
            </Typography>

            {error ? (
                <Alert severity="error" sx={{ mb: 2 }}>
                    {error}
                </Alert>
            ) : null}

            {loadingMentors ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                    <CircularProgress size={32} />
                </Box>
            ) : (
                <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ mb: 3 }}>
                    <FormControl sx={{ minWidth: 220 }} size="small">
                        <InputLabel id="pgm-mentor-label">Gran maestro</InputLabel>
                        <Select
                            labelId="pgm-mentor-label"
                            label="Gran maestro"
                            value={selectedSlug}
                            onChange={(e) => setSelectedSlug(e.target.value)}
                        >
                            {mentors.map((m) => (
                                <MenuItem key={m.slug} value={m.slug}>
                                    {m.display_name} ({m.game_count})
                                </MenuItem>
                            ))}
                        </Select>
                    </FormControl>
                    <FormControl sx={{ minWidth: 200 }} size="small">
                        <InputLabel id="pgm-color-label">Bando del GM</InputLabel>
                        <Select
                            labelId="pgm-color-label"
                            label="Bando del GM"
                            value={gmColor}
                            onChange={(e) => setGmColor(e.target.value)}
                        >
                            {GM_COLOR_OPTIONS.map((opt) => (
                                <MenuItem key={opt.value || 'all'} value={opt.value}>
                                    {opt.label}
                                </MenuItem>
                            ))}
                        </Select>
                    </FormControl>
                    {selectedMentor ? (
                        <Chip
                            label={`${selectedMentor.game_count} partidas en biblioteca`}
                            variant="outlined"
                            sx={{ alignSelf: 'center' }}
                        />
                    ) : null}
                </Stack>
            )}

            {loadingGames ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
                    <CircularProgress size={28} />
                </Box>
            ) : (
                <>
                    <Table size="small">
                        <TableHead>
                            <TableRow>
                                <TableCell>Blancas</TableCell>
                                <TableCell>Negras</TableCell>
                                <TableCell>Bando GM</TableCell>
                                <TableCell>Resultado</TableCell>
                                <TableCell>Fecha</TableCell>
                                <TableCell>ECO</TableCell>
                                <TableCell>Apertura</TableCell>
                                <TableCell align="right">Acción</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {gameRows.map((row) => (
                                <TableRow key={row.id} hover>
                                    <TableCell>{row.white_player}</TableCell>
                                    <TableCell>{row.black_player}</TableCell>
                                    <TableCell>{gmColorLabel(row.gm_color)}</TableCell>
                                    <TableCell>{row.result || '—'}</TableCell>
                                    <TableCell>{formatCoachDatePlayed(row.date_played)}</TableCell>
                                    <TableCell>{row.eco || '—'}</TableCell>
                                    <TableCell>{row.opening || '—'}</TableCell>
                                    <TableCell align="right">
                                        <Stack spacing={0.25} alignItems="flex-end">
                                            <Typography
                                                component={RouterLink}
                                                to={`/coach/pgm/play/${row.id}`}
                                                state={{
                                                    gmColor: row.gm_color,
                                                    displayName: row.display_name || selectedMentor?.display_name,
                                                    slug: row.slug || selectedSlug,
                                                    returnTo: '/coach/pgm',
                                                }}
                                                variant="body2"
                                                color="primary"
                                                sx={{ textDecoration: 'none', fontWeight: 600 }}
                                            >
                                                Jugar
                                            </Typography>
                                            <Typography
                                                component={RouterLink}
                                                to={`/coach/games/${row.id}/analysis`}
                                                variant="caption"
                                                color="text.secondary"
                                                sx={{ textDecoration: 'none' }}
                                            >
                                                Analizar
                                            </Typography>
                                        </Stack>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {!gameRows.length && !loadingGames && selectedSlug ? (
                                <TableRow>
                                    <TableCell colSpan={8}>
                                        <Typography variant="body2" color="text.secondary">
                                            Sin partidas para estos filtros.
                                        </Typography>
                                    </TableCell>
                                </TableRow>
                            ) : null}
                        </TableBody>
                    </Table>
                    {gamesTotal > 0 ? (
                        <TablePagination
                            component="div"
                            count={gamesTotal}
                            page={gamesPage}
                            onPageChange={(_, page) => setGamesPage(page)}
                            rowsPerPage={PGM_GAMES_PAGE_SIZE}
                            rowsPerPageOptions={[PGM_GAMES_PAGE_SIZE]}
                            labelDisplayedRows={paginationLabelRows}
                            labelRowsPerPage="Partidas por página:"
                        />
                    ) : null}
                </>
            )}
        </CoachPageLayout>
    )
}