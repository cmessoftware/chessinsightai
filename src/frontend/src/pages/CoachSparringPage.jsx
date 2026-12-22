import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
    Alert,
    Box,
    Button,
    CircularProgress,
    FormControl,
    InputLabel,
    MenuItem,
    Select,
    Stack,
    TextField,
    Typography,
} from '@mui/material'
import { Link as RouterLink } from 'react-router-dom'
import CoachStudyWorkspace from '../components/coach/CoachStudyWorkspace.jsx'
import { CoachPageLayout } from '../components/coach/CoachSubNav.jsx'
import {
    adjournSparringSession,
    createSparringSession,
    fetchAdjournedSparringSessions,
    fetchSparringAnalysis,
    fetchSparringSession,
    finishSparringSession,
    playSparringMove,
    requestSparringAnalysis,
    startSparringSession,
} from '../services/sparringService.js'
import { Chess } from 'chess.js'
import { createEmptyRoot } from '../utils/coachVariationTree.js'
import {
    SPARRING_LEVELS,
    SPARRING_MODES,
    SPARRING_THINK_TIMES,
    SPARRING_TIME_CONTROLS,
    buildSparringPlayTree,
    describeSparringAnalysis,
    describeSparringMode,
    describeSparringModeReview,
    describeSparringOrigin,
    describeSparringResult,
    formatSparringClock,
    sparringCoachAnalysisPath,
    isSparringHumanTurn,
    nextSparringPly,
    sparringCursorPath,
    sparringLevelById,
    sparringTimeControlById,
    uciFromBoardMove,
} from '../utils/sparringPlayTree.js'

const HUMAN_ELO = 1500

function colorLabel(color) {
    if (color === 'white') return 'blancas'
    if (color === 'black') return 'negras'
    return '—'
}

function pauseLabel(reason) {
    if (reason === 'adjourn') return 'Partida suspendida. Podés usar el resto de ChessDash y retomarla después.'
    if (reason === 'maia_timeout') return 'Maia tardó demasiado. La partida quedó en pausa.'
    if (reason === 'maia_error') return 'Maia no pudo responder. La partida quedó en pausa.'
    return 'La partida está en pausa.'
}

export default function CoachSparringPage() {
    const [humanColor, setHumanColor] = useState('white')
    const [levelId, setLevelId] = useState('1600')
    const [mode, setMode] = useState('normal')
    const [timeControlId, setTimeControlId] = useState('none')
    const [thinkTimeId, setThinkTimeId] = useState('normal')
    const [startFen, setStartFen] = useState('')
    const [startPgn, setStartPgn] = useState('')
    const [startPly, setStartPly] = useState('')
    const [exerciseId, setExerciseId] = useState('')
    const [planVersionId, setPlanVersionId] = useState('')
    const [session, setSession] = useState(null)
    const [adjourned, setAdjourned] = useState([])
    const [treeRoot, setTreeRoot] = useState(() => createEmptyRoot())
    const [cursorPath, setCursorPath] = useState([])
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')
    const [analysis, setAnalysis] = useState(null)
    const sessionRef = useRef(null)
    const analysisRequested = useRef('')
    sessionRef.current = session

    const applySession = useCallback((next) => {
        setSession(next)
        const built = buildSparringPlayTree(next)
        setTreeRoot(built.tree)
        setCursorPath(sparringCursorPath(next))
        if (built.error) setError(built.error)
    }, [])

    const startGame = useCallback(async () => {
        setBusy(true)
        setError('')
        try {
            const level = sparringLevelById(levelId)
            const clock = sparringTimeControlById(timeControlId)
            const plyText = startPly.trim()
            const created = await createSparringSession({
                human_color: humanColor,
                mode,
                bot_elo: level.botElo,
                human_elo: HUMAN_ELO,
                time_control: clock.timeControl,
                think_time: thinkTimeId,
                initial_fen: startFen.trim() || undefined,
                pgn: startPgn.trim() || undefined,
                pgn_ply: plyText === '' ? undefined : Number(plyText),
                exercise_version_id: exerciseId.trim() || undefined,
                plan_version_id: planVersionId.trim() || undefined,
            })
            const started = await startSparringSession(created.id)
            applySession(started)
        } catch (err) {
            setError(err.message || 'No se pudo empezar la partida.')
        } finally {
            setBusy(false)
        }
    }, [applySession, exerciseId, humanColor, levelId, mode, planVersionId, startFen, startPgn, startPly, thinkTimeId, timeControlId])

    const resumeGame = useCallback(async () => {
        if (!session?.id) return
        setBusy(true)
        setError('')
        try {
            const resumed = await startSparringSession(session.id)
            applySession(resumed)
        } catch (err) {
            setError(err.message || 'No se pudo reanudar la partida.')
        } finally {
            setBusy(false)
        }
    }, [applySession, session?.id])

    const refreshAdjourned = useCallback(() => {
        fetchAdjournedSparringSessions()
            .then((items) => setAdjourned(items || []))
            .catch(() => setAdjourned([]))
    }, [])

    useEffect(() => {
        if (session) {
            setAdjourned([])
            return undefined
        }
        refreshAdjourned()
        return undefined
    }, [refreshAdjourned, session])

    const adjournGame = useCallback(async () => {
        if (!session?.id) return
        setBusy(true)
        setError('')
        try {
            await adjournSparringSession(session.id)
            setSession(null)
            setTreeRoot(createEmptyRoot())
            setCursorPath([])
            setAnalysis(null)
            analysisRequested.current = ''
        } catch (err) {
            setError(err.message || 'No se pudo suspender la partida.')
        } finally {
            setBusy(false)
        }
    }, [session?.id])

    const resumeAdjourned = useCallback(
        async (sessionId) => {
            setBusy(true)
            setError('')
            try {
                const resumed = await startSparringSession(sessionId)
                applySession(resumed)
            } catch (err) {
                setError(err.message || 'No se pudo retomar la partida.')
            } finally {
                setBusy(false)
            }
        },
        [applySession],
    )

    const closeGame = useCallback(
        async (reason) => {
            if (!session?.id) return
            setBusy(true)
            setError('')
            try {
                const finished = await finishSparringSession(session.id, reason)
                applySession(finished)
            } catch (err) {
                setError(err.message || 'No se pudo cerrar la partida.')
            } finally {
                setBusy(false)
            }
        },
        [applySession, session?.id],
    )

    const onPgmBoardMove = useCallback(
        ({ from, to, promotion }) => {
            const current = sessionRef.current
            if (!current || busy || !isSparringHumanTurn(current)) return false
            const uci = uciFromBoardMove({ from, to, promotion })
            if (!uci) return false
            try {
                const chess = new Chess(current.current_fen)
                const played = chess.move({ from, to, promotion: promotion || undefined })
                if (!played) return false
                applySession({
                    ...current,
                    current_fen: chess.fen(),
                    moves: [...(current.moves || []), { uci, actor: 'human' }],
                })
            } catch {
                return false
            }
            const requestId = `ui-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`
            setBusy(true)
            setError('')
            playSparringMove(current.id, {
                uci,
                expected_ply: nextSparringPly(current),
                request_id: requestId,
            })
                .then((played) => {
                    applySession(played)
                })
                .catch(async (err) => {
                    setError(err.message || 'No se pudo jugar esa jugada.')
                    try {
                        const fresh = await fetchSparringSession(current.id)
                        applySession(fresh)
                    } catch {
                        /* keep the last known session */
                    }
                })
                .finally(() => {
                    setBusy(false)
                })
            return true
        },
        [applySession, busy],
    )

    useEffect(() => {
        if (!session?.id || session.status !== 'active' || !session.clock) return undefined
        const timer = window.setInterval(() => {
            fetchSparringSession(session.id)
                .then((fresh) => {
                    if (sessionRef.current?.id === fresh.id) applySession(fresh)
                })
                .catch(() => {})
        }, 1000)
        return () => window.clearInterval(timer)
    }, [applySession, session?.clock, session?.id, session?.status])

    useEffect(() => {
        if (!session?.id) {
            setAnalysis(null)
            analysisRequested.current = ''
            return undefined
        }
        const terminal = session.status === 'finished' || session.status === 'cancelled'
        const hasMoves = (session.moves || []).length || (session.prior_moves || []).length
        if (!terminal || !hasMoves) return undefined
        if (analysisRequested.current === session.id) return undefined
        analysisRequested.current = session.id
        let cancelled = false
        requestSparringAnalysis(session.id)
            .then((payload) => {
                if (!cancelled) setAnalysis(payload)
            })
            .catch((err) => {
                if (!cancelled) setError(err.message || 'No se pudo pedir el análisis de la partida.')
            })
        return () => {
            cancelled = true
            analysisRequested.current = ''
        }
    }, [session?.id, session?.moves, session?.status])

    useEffect(() => {
        if (!session?.id || !analysis) return undefined
        const rivalBusy = analysis.rival_status === 'pending' || analysis.rival_status === 'running'
        if (analysis.status !== 'pending' && analysis.status !== 'running' && !rivalBusy) return undefined
        const timer = window.setInterval(() => {
            fetchSparringAnalysis(session.id)
                .then((payload) => {
                    if (sessionRef.current?.id === session.id) setAnalysis(payload)
                })
                .catch(() => {})
        }, 2000)
        return () => window.clearInterval(timer)
    }, [analysis, session?.id])

    const humanTurn = isSparringHumanTurn(session)
    const boardLocked = busy || !humanTurn
    const resultText = describeSparringResult(session)
    const analysisText = describeSparringAnalysis(analysis)
    const analysisPath = sparringCoachAnalysisPath(analysis?.coach_game_id)
    const originText = describeSparringOrigin(session)
    const modeReviewText = describeSparringModeReview(analysis, session)
    const snapshot = session?.model_config_snapshot || {}
    const clock = session?.clock

    const subtitle = useMemo(() => {
        if (!session) return null
        return (
            <Stack spacing={1} sx={{ mb: 1 }}>
                <Typography variant="body2" color="text.secondary">
                    Jugás con {colorLabel(session.human_color)}
                    {snapshot.bot_elo ? ` · rival pedido ${snapshot.bot_elo}` : ''}
                    {snapshot.human_elo ? ` · tu nivel ${snapshot.human_elo}` : ''}
                    {` · modo ${describeSparringMode(session.mode)}`}
                    {session.plan_version_id ? ` · plan ${session.plan_version_id}` : ''}
                    {session.status === 'paused' ? ' · en pausa' : ''}
                    {busy ? ' · esperando al rival' : ''}
                    {originText ? ` · ${originText}` : ''}
                </Typography>
                {clock ? (
                    <Typography variant="body2">
                        Reloj blancas {formatSparringClock(clock.white_ms)} · negras{' '}
                        {formatSparringClock(clock.black_ms)}
                    </Typography>
                ) : null}
                {session.status === 'paused' ? (
                    <Alert severity="warning">{pauseLabel(session.pause_reason)}</Alert>
                ) : null}
                {resultText ? <Alert severity="info">{resultText}</Alert> : null}
                {modeReviewText ? <Alert severity="info">{modeReviewText}</Alert> : null}
                {analysisText ? (
                    <Alert severity={analysis?.status === 'failed' ? 'error' : 'info'}>
                        {analysisText}
                    </Alert>
                ) : null}
                {error ? <Alert severity="error">{error}</Alert> : null}
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                    {session.status === 'paused' ? (
                        <Button size="small" variant="contained" onClick={resumeGame} disabled={busy}>
                            Reanudar
                        </Button>
                    ) : null}
                    {session.status === 'active' || session.status === 'paused' ? (
                        <>
                            <Button
                                size="small"
                                variant="outlined"
                                onClick={() => closeGame('resign')}
                                disabled={busy}
                            >
                                Rendirse
                            </Button>
                            <Button
                                size="small"
                                variant="outlined"
                                onClick={() => closeGame('abandon')}
                                disabled={busy}
                            >
                                Abandonar
                            </Button>
                            {!clock && session.status === 'active' ? (
                                <Button
                                    size="small"
                                    variant="outlined"
                                    onClick={adjournGame}
                                    disabled={busy}
                                >
                                    Suspender
                                </Button>
                            ) : null}
                        </>
                    ) : null}
                    {session.status === 'finished' || session.status === 'cancelled' ? (
                        <>
                            {analysis?.status === 'completed' && analysisPath ? (
                                <Button
                                    size="small"
                                    variant="contained"
                                    component={RouterLink}
                                    to={analysisPath}
                                    state={{ returnTo: '/coach/sparring' }}
                                >
                                    Revisar análisis
                                </Button>
                            ) : null}
                            {analysis?.rival_status === 'completed' && analysis?.rival_coach_game_id ? (
                                <Button
                                    size="small"
                                    variant="outlined"
                                    component={RouterLink}
                                    to={sparringCoachAnalysisPath(analysis.rival_coach_game_id)}
                                    state={{ returnTo: '/coach/sparring' }}
                                >
                                    Revisar errores del rival
                                </Button>
                            ) : null}
                            <Button
                                size="small"
                                variant={analysis?.status === 'completed' ? 'outlined' : 'contained'}
                                onClick={() => {
                                    setSession(null)
                                    setTreeRoot(createEmptyRoot())
                                    setCursorPath([])
                                    setError('')
                                    setAnalysis(null)
                                    analysisRequested.current = ''
                                }}
                            >
                                Nueva partida
                            </Button>
                        </>
                    ) : null}
                </Stack>
            </Stack>
        )
    }, [
        analysis?.status,
        analysisPath,
        analysisText,
        busy,
        clock,
        adjournGame,
        closeGame,
        error,
        resultText,
        resumeGame,
        session,
        modeReviewText,
        originText,
        snapshot.bot_elo,
        snapshot.human_elo,
    ])

    if (!session) {
        return (
            <CoachPageLayout>
                <Box sx={{ maxWidth: 480, mx: 'auto', mt: 3, px: 2 }}>
                    <Typography variant="h5" sx={{ mb: 1 }}>
                        Sparring
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        Elegí color, nivel y ritmo. Podés continuar desde una FEN, un PGN o un
                        ejercicio. El tablero es el de análisis, sin evaluación en vivo. El nivel
                        elige la red Maia de ese Elo, no un Elo certificado.
                    </Typography>
                    {error ? (
                        <Alert severity="error" sx={{ mb: 2 }}>
                            {error}
                        </Alert>
                    ) : null}
                    {adjourned.length ? (
                        <Stack spacing={1} sx={{ mb: 2 }}>
                            <Typography variant="subtitle2">Partidas suspendidas</Typography>
                            <Typography variant="body2" color="text.secondary">
                                Podés usar el resto de ChessDash y retomarlas cuando quieras.
                            </Typography>
                            {adjourned.map((item) => (
                                <Stack key={item.id} direction="row" spacing={1} alignItems="center">
                                    <Typography variant="body2" sx={{ flex: 1 }}>
                                        {colorLabel(item.human_color)}
                                        {item.model_config_snapshot?.bot_elo
                                            ? ` · rival ${item.model_config_snapshot.bot_elo}`
                                            : ''}
                                    </Typography>
                                    <Button
                                        size="small"
                                        variant="outlined"
                                        onClick={() => resumeAdjourned(item.id)}
                                        disabled={busy}
                                    >
                                        Retomar
                                    </Button>
                                </Stack>
                            ))}
                        </Stack>
                    ) : null}
                    <Stack spacing={2}>
                        <FormControl fullWidth>
                            <InputLabel id="sparring-color-label">Color</InputLabel>
                            <Select
                                labelId="sparring-color-label"
                                label="Color"
                                value={humanColor}
                                onChange={(event) => setHumanColor(event.target.value)}
                            >
                                <MenuItem value="white">Blancas</MenuItem>
                                <MenuItem value="black">Negras</MenuItem>
                            </Select>
                        </FormControl>
                        <FormControl fullWidth>
                            <InputLabel id="sparring-level-label">Nivel</InputLabel>
                            <Select
                                labelId="sparring-level-label"
                                label="Nivel"
                                value={levelId}
                                onChange={(event) => setLevelId(event.target.value)}
                            >
                                {SPARRING_LEVELS.map((level) => (
                                    <MenuItem key={level.id} value={level.id}>
                                        {level.label}
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                        <FormControl fullWidth>
                            <InputLabel id="sparring-mode-label">Modo</InputLabel>
                            <Select
                                labelId="sparring-mode-label"
                                label="Modo"
                                value={mode}
                                onChange={(event) => setMode(event.target.value)}
                            >
                                {SPARRING_MODES.map((item) => (
                                    <MenuItem key={item.id} value={item.id}>
                                        {item.label}
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                        {mode === 'plan' ? (
                            <TextField
                                label="Plan versionado"
                                value={planVersionId}
                                onChange={(event) => setPlanVersionId(event.target.value)}
                                fullWidth
                                helperText="Identificador de la versión del plan. El sparring no corrige el plan."
                            />
                        ) : null}
                        {mode === 'conversion' || mode === 'resistance' ? (
                            <Alert severity="info">
                                Conversión y resistencia empiezan desde una FEN, un PGN o un ejercicio.
                            </Alert>
                        ) : null}
                        <FormControl fullWidth>
                            <InputLabel id="sparring-think-label">Tiempo de Maia</InputLabel>
                            <Select
                                labelId="sparring-think-label"
                                label="Tiempo de Maia"
                                value={thinkTimeId}
                                onChange={(event) => setThinkTimeId(event.target.value)}
                            >
                                {SPARRING_THINK_TIMES.map((item) => (
                                    <MenuItem key={item.id} value={item.id}>
                                        {item.label}
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                        <Typography variant="body2" color="text.secondary">
                            La elección queda en la partida: Instantáneo, Rápido, Normal o Lento.
                        </Typography>
                        <FormControl fullWidth>
                            <InputLabel id="sparring-clock-label">Ritmo</InputLabel>
                            <Select
                                labelId="sparring-clock-label"
                                label="Ritmo"
                                value={timeControlId}
                                onChange={(event) => setTimeControlId(event.target.value)}
                            >
                                {SPARRING_TIME_CONTROLS.map((item) => (
                                    <MenuItem key={item.id} value={item.id}>
                                        {item.label}
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                        <TextField
                            label="FEN inicial"
                            value={startFen}
                            onChange={(event) => setStartFen(event.target.value)}
                            fullWidth
                            helperText="Si solo cargás FEN, la historia queda incompleta."
                        />
                        <TextField
                            label="PGN"
                            value={startPgn}
                            onChange={(event) => setStartPgn(event.target.value)}
                            fullWidth
                            multiline
                            minRows={3}
                        />
                        <TextField
                            label="Ply del PGN"
                            value={startPly}
                            onChange={(event) => setStartPly(event.target.value)}
                            fullWidth
                            helperText="Vacío usa todas las jugadas del PGN."
                        />
                        <TextField
                            label="Ejercicio"
                            value={exerciseId}
                            onChange={(event) => setExerciseId(event.target.value)}
                            fullWidth
                            helperText="Identificador de la versión del ejercicio, junto con FEN o PGN."
                        />
                        <Button variant="contained" onClick={startGame} disabled={busy}>
                            {busy ? <CircularProgress size={20} /> : 'Empezar partida'}
                        </Button>
                    </Stack>
                </Box>
            </CoachPageLayout>
        )
    }

    return (
        <CoachStudyWorkspace
            title="Sparring"
            subtitle={subtitle}
            treeRoot={treeRoot}
            setTreeRoot={setTreeRoot}
            cursorPath={cursorPath}
            setCursorPath={setCursorPath}
            playerColor={session.human_color}
            boardOrientation={session.human_color}
            returnTo="/coach"
            backLabel="← Volver al Coach"
            showCoachSubNav
            pgmPlayShell
            lockBoardOrientation
            pgmBoardViewOnly={boardLocked}
            onPgmBoardMove={onPgmBoardMove}
            persistClassification={false}
        />
    )
}
