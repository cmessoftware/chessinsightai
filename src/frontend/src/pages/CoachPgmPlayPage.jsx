import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Close from '@mui/icons-material/Close'
import {
    Alert,
    Box,
    Button,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    IconButton,
    Paper,
    Typography,
} from '@mui/material'
import { Link as RouterLink, useLocation, useParams } from 'react-router-dom'
import CoachStudyWorkspace from '../components/coach/CoachStudyWorkspace.jsx'
import PgmAttemptChart from '../components/coach/PgmAttemptChart.jsx'
import { formatCoachGameDescription } from '../utils/coachGameDisplay.js'
import { getGame } from '../services/module07Service.js'
import { fetchPgmAttempts, fetchPgmGame, savePgmAttempt } from '../services/pgmService.js'
import { buildPgmPlayTree } from '../utils/pgmPlayTree.js'
import {
    autoAdvanceRivalMoves,
    isGameComplete,
    isGmTurnAtPath,
    pathAfterGmMove,
    validateGmMove,
} from '../utils/pgmPlaySession.js'
import { createEmptyRoot, getNodeAtPath } from '../utils/coachVariationTree.js'
import {
    PGM_HINT_MAX_LEVEL,
    buildPgmHintText,
    gmExpectedMove,
    pgmCommentAfterGmMove,
} from '../utils/pgmHints.js'
import {
    countGmPliesInMainLine,
    cpLossForGmPly,
    scoreFromAttempt,
} from '../utils/pgmScoring.js'
import { engineCpLossForWrongMove } from '../utils/pgmEngineCpLoss.js'
import { describePgmFinish } from '../utils/pgmFinishSummary.js'

const PGM_RETURN = '/coach/pgm'

function pgmColorLabel(gmColor) {
    if (gmColor === 'white') return 'blancas'
    if (gmColor === 'black') return 'negras'
    return '—'
}

function BoardBadge({ tone = 'info', onClose, children }) {
    const border =
        tone === 'error' ? 'error.main' : tone === 'success' ? 'success.main' : 'info.main'
    return (
        <Paper
            elevation={6}
            role="status"
            sx={{
                position: 'absolute',
                left: '50%',
                bottom: '12%',
                transform: 'translateX(-50%)',
                zIndex: 4,
                width: 'min(280px, 86%)',
                px: 1.5,
                py: 1,
                pointerEvents: 'auto',
                borderTop: 3,
                borderColor: border,
            }}
        >
            {onClose ? (
                <IconButton
                    size="small"
                    aria-label="Cerrar aviso"
                    onClick={onClose}
                    sx={{ position: 'absolute', top: 2, right: 2 }}
                >
                    <Close sx={{ fontSize: 16 }} />
                </IconButton>
            ) : null}
            {children}
        </Paper>
    )
}

/** PGM-FEAT-02/03: play shell + validación vs PGN y rival automático. */
export default function CoachPgmPlayPage() {
    const { gameId } = useParams()
    const location = useLocation()
    const [gameMeta, setGameMeta] = useState(null)
    const [pgmMeta, setPgmMeta] = useState(null)
    const [treeRoot, setTreeRoot] = useState(() => createEmptyRoot())
    const [cursorPath, setCursorPath] = useState([])
    const [error, setError] = useState(null)
    const [loading, setLoading] = useState(true)
    const [feedback, setFeedback] = useState(null)
    const [pendingReveal, setPendingReveal] = useState(false)
    const [revealExpected, setRevealExpected] = useState(null)
    const [hintLevel, setHintLevel] = useState(0)
    const [shownComment, setShownComment] = useState('')
    const [plyScores, setPlyScores] = useState([])
    const [pendingWrong, setPendingWrong] = useState(null)
    const [scoringBusy, setScoringBusy] = useState(false)
    const [helpOpen, setHelpOpen] = useState(false)
    const [hintHidden, setHintHidden] = useState(false)
    const [summaryOpen, setSummaryOpen] = useState(true)
    const [attemptHistory, setAttemptHistory] = useState({
        attempt_count: 0,
        best_score: null,
    })
    const [saveError, setSaveError] = useState('')
    const bootstrappedRef = useRef(false)
    const playSerialRef = useRef(1)
    const savedPlayRef = useRef(0)

    const gmColor = useMemo(() => {
        const fromNav = location.state?.gmColor
        if (fromNav === 'white' || fromNav === 'black') return fromNav
        if (pgmMeta?.gm_color === 'white' || pgmMeta?.gm_color === 'black') {
            return pgmMeta.gm_color
        }
        return 'white'
    }, [location.state?.gmColor, pgmMeta?.gm_color])

    const displayName = useMemo(() => {
        return (
            location.state?.displayName ||
            pgmMeta?.display_name ||
            pgmMeta?.slug ||
            'el gran maestro'
        )
    }, [location.state?.displayName, pgmMeta])

    const gameComplete = useMemo(
        () => isGameComplete(treeRoot, cursorPath),
        [treeRoot, cursorPath],
    )

    const gmTurn = useMemo(
        () => isGmTurnAtPath(treeRoot, cursorPath, gmColor) && !gameComplete,
        [treeRoot, cursorPath, gmColor, gameComplete],
    )

    const positionFen = useMemo(
        () => getNodeAtPath(treeRoot, cursorPath)?.fen || treeRoot?.fen,
        [treeRoot, cursorPath],
    )

    const totalGmPlies = useMemo(
        () => countGmPliesInMainLine(treeRoot, gmColor),
        [treeRoot, gmColor],
    )

    const attemptStats = useMemo(() => scoreFromAttempt(plyScores), [plyScores])

    const finishSummary = useMemo(
        () => describePgmFinish({ result: gameMeta?.result, gmColor }),
        [gameMeta?.result, gmColor],
    )

    const hintText = useMemo(() => {
        if (!gmTurn || pendingReveal || hintLevel < 1) return ''
        const expected = gmExpectedMove(treeRoot, cursorPath)
        return buildPgmHintText(expected, positionFen, hintLevel)
    }, [cursorPath, gmTurn, hintLevel, pendingReveal, positionFen, treeRoot])

    useEffect(() => {
        setHintLevel(0)
        setHintHidden(false)
    }, [cursorPath])

    useEffect(() => {
        if (feedback?.severity !== 'success') return undefined
        const timer = setTimeout(() => setFeedback(null), 2200)
        return () => clearTimeout(timer)
    }, [feedback])

    const prevGmTurnRef = useRef(false)
    useEffect(() => {
        const wasGmTurn = prevGmTurnRef.current
        if (gmTurn && !pendingReveal && !wasGmTurn) {
            setShownComment('')
        }
        prevGmTurnRef.current = gmTurn
    }, [gmTurn, pendingReveal])

    const applyPathWithRival = useCallback(
        (path) => {
            const afterRival = autoAdvanceRivalMoves(treeRoot, path, gmColor)
            setCursorPath(afterRival)
        },
        [treeRoot, gmColor],
    )

    useEffect(() => {
        bootstrappedRef.current = false
        setPlyScores([])
        setPendingWrong(null)
        setSummaryOpen(true)
        setSaveError('')
        playSerialRef.current = 1
        savedPlayRef.current = 0
    }, [gameId])

    const recordGmPly = useCallback((row) => {
        setPlyScores((prev) => [...prev, row])
    }, [])

    useEffect(() => {
        if (!treeRoot?.children?.length || bootstrappedRef.current) return
        bootstrappedRef.current = true
        setCursorPath((path) => autoAdvanceRivalMoves(treeRoot, path, gmColor))
    }, [treeRoot, gmColor])

    useEffect(() => {
        let cancelled = false
        setLoading(true)
        setError(null)
        Promise.all([getGame(gameId), fetchPgmGame(gameId)])
            .then(([g, pgm]) => {
                if (cancelled) return
                setGameMeta(g)
                setPgmMeta(pgm)
                if (!g?.pgn) {
                    setTreeRoot(createEmptyRoot())
                    setCursorPath([])
                    return
                }
                const { error: treeError, tree } = buildPgmPlayTree(g.pgn)
                if (treeError) {
                    setTreeRoot(tree || createEmptyRoot())
                } else {
                    setTreeRoot(tree)
                }
                setCursorPath([])
            })
            .catch((err) => {
                if (!cancelled) setError(err.message || 'No se pudo cargar la partida PGM.')
            })
            .finally(() => {
                if (!cancelled) setLoading(false)
            })
        return () => {
            cancelled = true
        }
    }, [gameId])

    const showPgmCommentForPath = useCallback(
        (gmMovePath) => {
            const text = pgmCommentAfterGmMove(treeRoot, gmMovePath)
            setShownComment(text)
        },
        [treeRoot],
    )

    const onPgmBoardMove = useCallback(
        ({ from, to, promotion }) => {
            if (pendingReveal || gameComplete || !gmTurn) return false
            const result = validateGmMove(treeRoot, cursorPath, { from, to, promotion })
            if (result.ok) {
                const hintsUsed = hintLevel
                const expected = gmExpectedMove(treeRoot, cursorPath)
                recordGmPly({
                    outcome: 'exact',
                    hintsUsed,
                    san: expected?.san,
                    engineCpLoss: null,
                })
                setPendingReveal(false)
                setRevealExpected(null)
                setPendingWrong(null)
                setHintLevel(0)
                const afterGm = pathAfterGmMove(treeRoot, cursorPath)
                showPgmCommentForPath(afterGm)
                const cp = cpLossForGmPly({ outcome: 'exact', hintsUsed })
                setFeedback({
                    severity: 'success',
                    message:
                        cp > 0
                            ? `¡Jugada correcta! (+${cp} cp de penalidad por pistas en este ply).`
                            : '¡Jugada correcta!',
                })
                applyPathWithRival(afterGm)
                return true
            }
            const hintsUsed = hintLevel
            setShownComment('')
            setHintLevel(0)
            setPendingWrong({
                hintsUsed,
                from,
                to,
                promotion,
                expectedSan: result.expectedSan,
                fenBefore: positionFen,
            })
            setFeedback({
                severity: 'error',
                message: `Jugada incorrecta. La del GM en la partida era ${result.expectedSan || '—'}.`,
            })
            setPendingReveal(true)
            setRevealExpected({
                expectedSan: result.expectedSan,
            })
            return false
        },
        [
            applyPathWithRival,
            cursorPath,
            gameComplete,
            gmTurn,
            hintLevel,
            pendingReveal,
            positionFen,
            recordGmPly,
            showPgmCommentForPath,
            treeRoot,
        ],
    )

    const revealGmMove = useCallback(() => {
        if (!pendingReveal) return
        const afterGm = pathAfterGmMove(treeRoot, cursorPath)
        const refFen = getNodeAtPath(treeRoot, afterGm)?.fen
        const wrong = pendingWrong
        const finishReveal = (engineCpLoss) => {
            recordGmPly({
                outcome: 'revealed',
                hintsUsed: wrong?.hintsUsed ?? 0,
                san: wrong?.expectedSan || revealExpected?.expectedSan,
                engineCpLoss,
            })
            setPendingReveal(false)
            setRevealExpected(null)
            setPendingWrong(null)
            setHintLevel(0)
            showPgmCommentForPath(afterGm)
            const cp = cpLossForGmPly({
                outcome: 'revealed',
                hintsUsed: wrong?.hintsUsed ?? 0,
                engineCpLoss,
            })
            setFeedback({
                severity: 'warning',
                message: `Se aplicó la jugada del GM (${revealExpected?.expectedSan || '…'}). Pérdida estimada: ${cp} cp en este ply.`,
            })
            applyPathWithRival(afterGm)
            setScoringBusy(false)
        }
        if (wrong?.fenBefore && refFen && wrong.from && wrong.to) {
            setScoringBusy(true)
            engineCpLossForWrongMove(
                wrong.fenBefore,
                { from: wrong.from, to: wrong.to, promotion: wrong.promotion },
                refFen,
                gmColor,
            )
                .then(finishReveal)
                .catch(() => finishReveal(null))
        } else {
            finishReveal(null)
        }
    }, [
        applyPathWithRival,
        cursorPath,
        gmColor,
        pendingReveal,
        pendingWrong,
        recordGmPly,
        revealExpected,
        showPgmCommentForPath,
        treeRoot,
    ])

    useEffect(() => {
        if (!gameId || (gmColor !== 'white' && gmColor !== 'black')) return undefined
        let cancelled = false
        fetchPgmAttempts(gameId, gmColor)
            .then((data) => {
                if (!cancelled && data) setAttemptHistory(data)
            })
            .catch(() => {
                if (!cancelled) setSaveError('No se pudo leer el historial de intentos.')
            })
        return () => {
            cancelled = true
        }
    }, [gameId, gmColor])

    useEffect(() => {
        if (!gameComplete || !gameId || attemptStats.plies < 1) return
        if (savedPlayRef.current === playSerialRef.current) return
        const serial = playSerialRef.current
        savedPlayRef.current = serial
        savePgmAttempt(gameId, {
            gm_color: gmColor,
            score: attemptStats.score,
            average_cp_loss: attemptStats.averageCpLoss,
            plies: attemptStats.plies,
            ply_scores: plyScores,
        })
            .then((data) => {
                if (savedPlayRef.current !== serial) return
                setAttemptHistory(data)
                setSaveError('')
            })
            .catch(() => {
                if (savedPlayRef.current === serial) {
                    setSaveError('No se pudo guardar este intento. El puntaje de esta vez sigue en pantalla.')
                }
            })
    }, [attemptStats, gameComplete, gameId, gmColor, plyScores])

    const retryAttempt = useCallback(() => {
        playSerialRef.current += 1
        savedPlayRef.current = 0
        setSummaryOpen(false)
        setPlyScores([])
        setPendingWrong(null)
        setPendingReveal(false)
        setRevealExpected(null)
        setHintLevel(0)
        setHintHidden(false)
        setShownComment('')
        setFeedback(null)
        setSaveError('')
        bootstrappedRef.current = true
        setCursorPath(autoAdvanceRivalMoves(treeRoot, [], gmColor))
    }, [gmColor, treeRoot])

    const requestHint = useCallback(() => {
        setHintHidden(false)
        setHintLevel((lvl) => Math.min(PGM_HINT_MAX_LEVEL, lvl + 1))
    }, [])

    const pgmBoardViewOnly = !gmTurn || pendingReveal || gameComplete

    if (loading) {
        return <CircularProgress size={32} sx={{ display: 'block', mx: 'auto', my: 6 }} />
    }

    if (error) {
        return (
            <Alert severity="error" sx={{ m: 2 }}>
                {error}
            </Alert>
        )
    }

    return (
        <CoachStudyWorkspace
            title="PGM — Jugar como gran maestro"
            subtitle={
                <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1, mb: 1 }}>
                    <Typography variant="body2" color="text.secondary">
                        {displayName} ({pgmColorLabel(gmColor)})
                        {totalGmPlies > 0
                            ? ` · ${attemptStats.score}/100 (${attemptStats.plies}/${totalGmPlies})`
                            : ''}
                        {attemptHistory.attempt_count > 0
                            ? ` · Mejor ${attemptHistory.best_score}/100 · ${attemptHistory.attempt_count} intento${attemptHistory.attempt_count === 1 ? '' : 's'}`
                            : ''}
                    </Typography>
                    <Button size="small" variant="text" onClick={() => setHelpOpen(true)}>
                        Ayuda
                    </Button>
                    {gameComplete && !summaryOpen ? (
                        <Button size="small" variant="text" onClick={() => setSummaryOpen(true)}>
                            Ver resumen
                        </Button>
                    ) : null}
                    {gmTurn && !pendingReveal && hintLevel < PGM_HINT_MAX_LEVEL ? (
                        <Button size="small" variant="outlined" onClick={requestHint}>
                            {hintLevel < 1 ? 'Pedir pista' : `Pista ${hintLevel + 1}/${PGM_HINT_MAX_LEVEL}`}
                        </Button>
                    ) : null}
                    {gameMeta ? (
                        <Typography variant="body2" color="text.secondary">
                            {formatCoachGameDescription(gameMeta)}
                        </Typography>
                    ) : null}
                    <Typography variant="body2">
                        <RouterLink to={`/coach/games/${gameId}/analysis`}>Análisis</RouterLink>
                    </Typography>
                    <Dialog open={helpOpen} onClose={() => setHelpOpen(false)} maxWidth="xs" fullWidth>
                        <DialogTitle sx={{ pr: 6, position: 'relative' }}>
                            Cómo jugar
                            <IconButton
                                aria-label="Cerrar ayuda"
                                onClick={() => setHelpOpen(false)}
                                sx={{ position: 'absolute', right: 8, top: 8 }}
                            >
                                <Close />
                            </IconButton>
                        </DialogTitle>
                        <DialogContent>
                            <Typography variant="body2" sx={{ mb: 1 }}>
                                Jugás como <strong>{displayName}</strong> ({pgmColorLabel(gmColor)}).
                                El tablero queda fijo. Movés solo por el gran maestro; el rival avanza
                                solo según la partida.
                            </Typography>
                            <Typography variant="body2">
                                Si la jugada no es la de la partida, el cartel sobre el tablero muestra
                                la del GM y la jugás desde ahí. En ese ply no hay más pistas; en la
                                siguiente jugada del GM podés pedirlas de nuevo.
                            </Typography>
                        </DialogContent>
                    </Dialog>
                    <Dialog
                        open={gameComplete && summaryOpen}
                        onClose={() => setSummaryOpen(false)}
                        maxWidth="sm"
                        fullWidth
                    >
                        <DialogTitle>Recorrido completo</DialogTitle>
                        <DialogContent>
                            <Typography variant="body1" sx={{ mb: 1 }}>
                                Usted jugó como <strong>{displayName}</strong> (
                                {pgmColorLabel(gmColor)}).
                            </Typography>
                            <Typography variant="h6" sx={{ mb: 0.5 }}>
                                {finishSummary.headline}
                            </Typography>
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                                {finishSummary.detail}
                            </Typography>
                            <Typography variant="body2">
                                Puntaje de este intento: <strong>{attemptStats.score}</strong>/100
                                {attemptStats.plies > 0
                                    ? ` (Δcp medio ${attemptStats.averageCpLoss})`
                                    : ''}
                                .
                            </Typography>
                            {attemptHistory.attempt_count > 0 ? (
                                <Typography variant="body2" sx={{ mt: 1 }}>
                                    Mejor puntaje: <strong>{attemptHistory.best_score}</strong>/100 en{' '}
                                    {attemptHistory.attempt_count} intento
                                    {attemptHistory.attempt_count === 1 ? '' : 's'}. Los anteriores se
                                    conservan.
                                </Typography>
                            ) : null}
                            {saveError ? (
                                <Typography variant="body2" color="error" sx={{ mt: 1 }}>
                                    {saveError}
                                </Typography>
                            ) : null}
                            <PgmAttemptChart items={attemptHistory.items} />
                        </DialogContent>
                        <DialogActions>
                            <Button onClick={retryAttempt}>Jugar de nuevo</Button>
                            <Button onClick={() => setSummaryOpen(false)}>Cerrar</Button>
                            <Button
                                component={RouterLink}
                                to={`/coach/games/${gameId}/analysis`}
                                variant="contained"
                            >
                                Abrir análisis
                            </Button>
                        </DialogActions>
                    </Dialog>
                </Box>
            }
            boardOverlay={
                <>
                    {!gameComplete && pendingReveal ? (
                        <BoardBadge tone="error">
                            <Typography variant="caption" color="text.secondary">
                                {displayName}
                            </Typography>
                            <Typography variant="h5" sx={{ fontWeight: 700, lineHeight: 1.2, pr: 2 }}>
                                {revealExpected?.expectedSan || '—'}
                            </Typography>
                            <Typography variant="body2" sx={{ mt: 0.5, mb: 1 }}>
                                Esa es la jugada de la partida.
                                {scoringBusy ? ' Calculando…' : ''}
                            </Typography>
                            <Button
                                variant="contained"
                                size="small"
                                onClick={revealGmMove}
                                disabled={scoringBusy}
                            >
                                Jugar {revealExpected?.expectedSan || 'la jugada del GM'}
                            </Button>
                        </BoardBadge>
                    ) : null}
                    {!gameComplete && !pendingReveal && hintText && !hintHidden ? (
                        <BoardBadge tone="info" onClose={() => setHintHidden(true)}>
                            <Typography variant="body2" sx={{ pr: 2 }}>
                                {hintText}
                            </Typography>
                        </BoardBadge>
                    ) : null}
                    {!gameComplete && !pendingReveal && shownComment ? (
                        <BoardBadge tone="info" onClose={() => setShownComment('')}>
                            <Typography variant="caption" color="text.secondary">
                                Comentario de esta jugada
                            </Typography>
                            <Typography variant="body2" sx={{ pr: 2, maxHeight: 120, overflow: 'auto' }}>
                                {shownComment}
                            </Typography>
                        </BoardBadge>
                    ) : null}
                    {!gameComplete && !pendingReveal && !shownComment && feedback?.severity === 'success' ? (
                        <BoardBadge tone="success" onClose={() => setFeedback(null)}>
                            <Typography variant="body2" sx={{ pr: 2 }}>
                                {feedback.message}
                            </Typography>
                        </BoardBadge>
                    ) : null}
                </>
            }
            treeRoot={treeRoot}
            setTreeRoot={setTreeRoot}
            cursorPath={cursorPath}
            setCursorPath={setCursorPath}
            playerColor={gmColor}
            boardOrientation={gmColor}
            gameMeta={gameMeta}
            gameId={gameId}
            returnTo={location.state?.returnTo || PGM_RETURN}
            backLabel="← Volver al catálogo PGM"
            showCoachSubNav
            pgmPlayShell
            lockBoardOrientation
            pgmBoardViewOnly={pgmBoardViewOnly}
            onPgmBoardMove={onPgmBoardMove}
            persistClassification={false}
            sourcePgn={gameMeta?.pgn}
        />
    )
}