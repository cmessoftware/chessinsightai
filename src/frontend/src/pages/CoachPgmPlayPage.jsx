import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Alert, Button, CircularProgress, Typography } from '@mui/material'
import { Link as RouterLink, useLocation, useParams } from 'react-router-dom'
import CoachStudyWorkspace from '../components/coach/CoachStudyWorkspace.jsx'
import { formatCoachGameDescription } from '../utils/coachGameDisplay.js'
import { getGame } from '../services/module07Service.js'
import { fetchPgmGame } from '../services/pgmService.js'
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

const PGM_RETURN = '/coach/pgm'

function pgmColorLabel(gmColor) {
    if (gmColor === 'white') return 'blancas'
    if (gmColor === 'black') return 'negras'
    return '—'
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
    const bootstrappedRef = useRef(false)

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

    const hintText = useMemo(() => {
        if (!gmTurn || pendingReveal || hintLevel < 1) return ''
        const expected = gmExpectedMove(treeRoot, cursorPath)
        return buildPgmHintText(expected, positionFen, hintLevel)
    }, [cursorPath, gmTurn, hintLevel, pendingReveal, positionFen, treeRoot])

    useEffect(() => {
        setHintLevel(0)
    }, [cursorPath])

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

    const requestHint = useCallback(() => {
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
                <>
                    <Alert severity="info" sx={{ mb: 1 }}>
                        Jugás como <strong>{displayName}</strong> ({pgmColorLabel(gmColor)}). El
                        tablero queda fijo a ese punto de vista.
                        {totalGmPlies > 0 ? (
                            <>
                                {' '}
                                Puntaje parcial: <strong>{attemptStats.score}</strong>/100 (
                                {attemptStats.plies}/{totalGmPlies} jugadas GM
                                {attemptStats.plies > 0
                                    ? `, Δcp medio ${attemptStats.averageCpLoss}`
                                    : ''}
                                ).
                            </>
                        ) : null}
                    </Alert>
                    {scoringBusy ? (
                        <Typography variant="caption" color="text.secondary" sx={{ mb: 1, display: 'block' }}>
                            Calculando pérdida en centipeones (Stockfish WASM)…
                        </Typography>
                    ) : null}
                    {gmTurn && !pendingReveal ? (
                        hintLevel < PGM_HINT_MAX_LEVEL ? (
                            <Button
                                variant="outlined"
                                size="small"
                                sx={{ mb: 1, mr: 1 }}
                                onClick={requestHint}
                            >
                                {hintLevel < 1
                                    ? 'Pedir pista'
                                    : `Siguiente pista (${hintLevel}/${PGM_HINT_MAX_LEVEL})`}
                            </Button>
                        ) : (
                            <Typography variant="caption" color="text.secondary" sx={{ mb: 1, display: 'block' }}>
                                Sin más pistas en esta jugada (máx. {PGM_HINT_MAX_LEVEL}).
                            </Typography>
                        )
                    ) : null}
                    {pendingReveal ? (
                        <Alert severity="info" sx={{ mb: 1 }}>
                            Tras un error no hay más pistas en este ply. Usá «Continuar con la jugada
                            del GM»; en la <strong>siguiente</strong> jugada del GM volvé a pedir
                            pista.
                        </Alert>
                    ) : null}
                    {hintText ? (
                        <Alert severity="warning" sx={{ mb: 1 }}>
                            {hintText}
                        </Alert>
                    ) : null}
                    {shownComment ? (
                        <Alert severity="info" sx={{ mb: 1 }}>
                            <Typography variant="subtitle2" sx={{ mb: 0.5 }}>
                                Comentario del PGN (esta jugada)
                            </Typography>
                            {shownComment}
                        </Alert>
                    ) : null}
                    {feedback ? (
                        <Alert severity={feedback.severity} sx={{ mb: 1 }}>
                            {feedback.message}
                        </Alert>
                    ) : null}
                    {pendingReveal ? (
                        <Button variant="contained" size="small" sx={{ mb: 1 }} onClick={revealGmMove}>
                            Continuar con la jugada del GM
                        </Button>
                    ) : null}
                    {gameComplete ? (
                        <Alert severity="success" sx={{ mb: 1 }}>
                            Recorrido de la partida completo. Resultado histórico:{' '}
                            {gameMeta?.result || '—'}. Puntaje del intento:{' '}
                            <strong>{attemptStats.score}</strong>/100 (promedio{' '}
                            {attemptStats.averageCpLoss} cp de pérdida por jugada GM).
                        </Alert>
                    ) : null}
                    {!gameComplete && !gmTurn && !pendingReveal ? (
                        <Alert severity="info" sx={{ mb: 1 }}>
                            Jugada del rival…
                        </Alert>
                    ) : null}
                    {gameMeta ? (
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                            {formatCoachGameDescription(gameMeta)}
                        </Typography>
                    ) : null}
                    <Typography variant="body2" sx={{ mb: 1 }}>
                        <RouterLink to={`/coach/games/${gameId}/analysis`}>
                            Abrir análisis Coach (PGN completo)
                        </RouterLink>
                    </Typography>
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