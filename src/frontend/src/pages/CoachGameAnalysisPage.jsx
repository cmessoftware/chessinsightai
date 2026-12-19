import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
    Alert,
    Box,
    Button,
    CircularProgress,
    Collapse,
    Dialog,
    DialogContent,
    DialogTitle,
    IconButton,
    List,
    ListItemButton,
    ListItemText,
    Paper,
    Tooltip,
    Typography,
} from '@mui/material'
import HelpOutline from '@mui/icons-material/HelpOutline'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import CoachStudyWorkspace from '../components/coach/CoachStudyWorkspace.jsx'
import { COACH_RETURN_PARTIDAS } from '../components/coach/CoachSubNav.jsx'
import { formatCoachGameDescription } from '../utils/coachGameDisplay.js'
import {
    createAnalysisJob,
    deleteCoachGame,
    getAnalysisJob,
    getCoachGameStudy,
    getDecision,
    getGame,
    listDecisions,
    parseApiDetail,
    patchCoachChapterName,
    renameCoachStudy,
    reorderCoachStudyChapters,
} from '../services/module07Service.js'
import {
    CoachStudyChapterButtons,
    CoachStudyChapterList,
    CoachStudyContext,
    chapterPositionLabel,
    openStudyChapter,
} from '../components/coach/CoachStudyChapters.jsx'
import { useCoachStudyNav } from '../utils/coachStudyNavContext.js'
import {
    coachPovChoices,
    coachPovColor,
    coachPovSelection,
    resolveCoachPlayerColor,
} from '../utils/coachPlayerColor.js'
import {
    COACH_CRITICALITY_REFERENCE,
    criticalitySummary,
} from '../utils/coachCriticalityReason.js'
import { buildReplayFromPgn } from '../utils/coachPgnReplay.js'
import { buildTreeFromPgn, extractMovetextFromPgn } from '../utils/coachPgnTreeParse.js'
import { studyNameFromSingleGame } from '../utils/coachPgnStudyImport.js'
import {
    COACH_DEEP_EMPTY,
    coachDeepAnalysisWait,
} from '../utils/coachDeepAnalysisWait.js'
import { loadCoachAnalysisCursor, saveCoachLastGameId } from '../utils/coachLastGameSession.js'
import { loadCoachStudyDraft } from '../utils/coachStudyDraftSession.js'
import {
    buildTreeFromMainLine,
    createEmptyRoot,
    getNodeAtPath,
    mainLineEndPath,
    mainLinePathForPlyCount,
} from '../utils/coachVariationTree.js'

/** Análisis de una sola partida: tablero + MultiPV por punto crítico. */
export default function CoachGameAnalysisPage({ fixedGameId = null, lastGame = false }) {
    const { gameId: routeGameId } = useParams()
    const gameId = fixedGameId || routeGameId
    const location = useLocation()
    const navigate = useNavigate()
    const { setStudyChapter } = useCoachStudyNav()
    const returnTo = location.state?.returnTo || COACH_RETURN_PARTIDAS
    const [study, setStudy] = useState(null)
    const [studyError, setStudyError] = useState('')
    const [navBusy, setNavBusy] = useState(false)
    const [chaptersOpen, setChaptersOpen] = useState(() =>
        typeof window === 'undefined'
            ? true
            : window.matchMedia('(min-width:900px)').matches,
    )

    const [gameMeta, setGameMeta] = useState(null)
    const [treeRoot, setTreeRoot] = useState(() => createEmptyRoot())
    const [cursorPath, setCursorPath] = useState([])
    const [decisions, setDecisions] = useState([])
    const [selectedId, setSelectedId] = useState(null)
    const [detail, setDetail] = useState(null)
    const [error, setError] = useState(null)
    const [loading, setLoading] = useState(true)
    const [deepRunning, setDeepRunning] = useState(false)
    const [deepJob, setDeepJob] = useState(null)
    const [deepNotice, setDeepNotice] = useState('')
    const jobErrorHold = useRef(false)
    const [criterionOpen, setCriterionOpen] = useState(false)
    const [importBanner] = useState(() => location.state?.message || null)
    const [povUsername, setPovUsername] = useState('')
    const seenGameId = useRef(gameId)
    if (seenGameId.current !== gameId) {
        seenGameId.current = gameId
        setGameMeta(null)
        setTreeRoot(createEmptyRoot())
        setCursorPath([])
        setStudy(null)
        setPovUsername('')
    }

    const loadDecisions = useCallback(async () => {
        const rows = await listDecisions(gameId)
        setDecisions(rows)
        return rows
    }, [gameId])

    useEffect(() => {
        if (gameId) saveCoachLastGameId(gameId)
        setDeepNotice('')
    }, [gameId])

    useEffect(() => {
        let cancelled = false
        setSelectedId(null)
        setDetail(null)
        setDecisions([])
        setError(null)
        setLoading(true)
        setTreeRoot(createEmptyRoot())
        setCursorPath([])
        setStudy(null)

        Promise.all([
            getGame(gameId),
            getCoachGameStudy(gameId).catch(() => null),
        ])
            .then(([g, found]) => {
                if (cancelled) return
                setStudy(found)
                setGameMeta(g)
                const preferStart = Boolean(found) && !loadCoachAnalysisCursor(gameId)
                if (g?.pgn) {
                    const draft = loadCoachStudyDraft(gameId)
                    const serverPgn = g.pgn
                    const draftText = draft?.trim() || ''
                    const serverHasVars = extractMovetextFromPgn(serverPgn).includes('(')
                    const draftHasVars = extractMovetextFromPgn(draftText).includes('(')
                    const pgnForTree =
                        draftText &&
                        draftText !== serverPgn.trim() &&
                        !(serverHasVars && !draftHasVars)
                            ? draftText
                            : serverPgn

                    const applyTree = (tree) => {
                        setTreeRoot(tree)
                        const saved = loadCoachAnalysisCursor(gameId)
                        if (saved && getNodeAtPath(tree, saved)) setCursorPath(saved)
                        else setCursorPath(preferStart ? [] : mainLineEndPath(tree))
                    }

                    const fromTree = buildTreeFromPgn(pgnForTree)
                    if (!fromTree.error && fromTree.tree?.children?.length) {
                        applyTree(fromTree.tree)
                    } else if (pgnForTree !== serverPgn) {
                        const fromServer = buildTreeFromPgn(serverPgn)
                        if (
                            !fromServer.error &&
                            fromServer.tree?.children?.length
                        ) {
                            applyTree(fromServer.tree)
                        } else {
                            const built = buildReplayFromPgn(serverPgn)
                            if (built.error) {
                                setTreeRoot(createEmptyRoot(built.fens[0]))
                                setCursorPath([])
                            } else {
                                applyTree(
                                    buildTreeFromMainLine(
                                        built.fens,
                                        built.ucis,
                                        built.moves,
                                    ),
                                )
                            }
                        }
                    } else {
                        const built = buildReplayFromPgn(g.pgn)
                        if (built.error) {
                            setTreeRoot(createEmptyRoot(built.fens[0]))
                            setCursorPath([])
                        } else {
                            const tree = buildTreeFromMainLine(
                                built.fens,
                                built.ucis,
                                built.moves,
                            )
                            setTreeRoot(tree)
                            const saved = loadCoachAnalysisCursor(gameId)
                            if (saved && getNodeAtPath(tree, saved)) setCursorPath(saved)
                            else setCursorPath(preferStart ? [] : mainLineEndPath(tree))
                        }
                    }
                }
            })
            .catch(() => {
                if (!cancelled) setGameMeta(null)
            })
        return () => {
            cancelled = true
        }
    }, [gameId])

    useEffect(() => {
        setStudyChapter(Boolean(study?.chapters?.length))
        return () => setStudyChapter(false)
    }, [setStudyChapter, study])

    const openChapter = useCallback(
        async (chapterId) => {
            if (!chapterId || chapterId === gameId || navBusy) return
            setNavBusy(true)
            setStudyError('')
            const result = await openStudyChapter(navigate, chapterId, location.state)
            if (!result.ok) setStudyError(result.error || 'No se pudo cambiar de capítulo.')
            setNavBusy(false)
        },
        [gameId, location.state, navBusy, navigate],
    )

    const renameStudy = useCallback(
        async (nextName) => {
            if (!study?.study_name) return
            try {
                await renameCoachStudy(study.study_name, nextName)
                const found = await getCoachGameStudy(gameId)
                setStudy(found)
            } catch (err) {
                throw new Error(parseApiDetail(err))
            }
        },
        [gameId, study],
    )

    const renameChapter = useCallback(
        async (chapterGameId, nextName) => {
            try {
                await patchCoachChapterName(chapterGameId, nextName)
                const found = await getCoachGameStudy(gameId)
                setStudy(found)
                if (String(chapterGameId) === String(gameId)) {
                    const refreshed = await getGame(gameId)
                    setGameMeta(refreshed)
                }
            } catch (err) {
                throw new Error(parseApiDetail(err))
            }
        },
        [gameId],
    )

    const reorderChapters = useCallback(
        async (gameIds) => {
            if (!study?.study_name) return
            try {
                await reorderCoachStudyChapters(study.study_name, gameIds)
                const found = await getCoachGameStudy(gameId)
                setStudy(found)
            } catch (err) {
                throw new Error(parseApiDetail(err) || 'No se pudo reordenar los capítulos.')
            }
        },
        [gameId, study],
    )

    const deleteChapter = useCallback(
        async (chapterGameId) => {
            const chapters = study?.chapters || []
            const index = chapters.findIndex(
                (chapter) => String(chapter.game_id) === String(chapterGameId),
            )
            try {
                await deleteCoachGame(chapterGameId)
            } catch (err) {
                setStudyError(parseApiDetail(err) || 'No se pudo eliminar el capítulo.')
                throw err
            }
            if (String(chapterGameId) !== String(gameId)) {
                const found = await getCoachGameStudy(gameId)
                setStudy(found)
                return
            }
            const neighbor = chapters[index + 1] || chapters[index - 1]
            if (neighbor?.game_id) {
                navigate(`/coach/games/${neighbor.game_id}/analysis`, {
                    state: location.state || {},
                })
                return
            }
            navigate('/coach/estudios')
        },
        [gameId, location.state, navigate, study],
    )

    const cancelDeepWait = useCallback(() => {
        setDeepJob(null)
        setDeepRunning(false)
        setLoading(false)
    }, [])

    useEffect(() => {
        let cancelled = false
        let timer
        const activeJob = deepJob && deepJob.gameId === gameId ? deepJob : null
        const preserveError = jobErrorHold.current

        const applyRows = (rows) => {
            setSelectedId((prev) => (prev && rows.some((row) => row.id === prev) ? prev : null))
        }

        const poll = async () => {
            try {
                if (activeJob) {
                    const job = await getAnalysisJob(activeJob.id)
                    if (cancelled) return
                    const wait = coachDeepAnalysisWait(job)
                    if (wait.waiting) {
                        timer = setTimeout(poll, 4000)
                        setLoading(false)
                        return
                    }
                    setDeepJob(null)
                    if (wait.failed) {
                        jobErrorHold.current = true
                        setError(wait.error)
                        setDeepNotice('')
                        setLoading(false)
                        return
                    }
                    if (wait.cancelled) {
                        setLoading(false)
                        return
                    }
                    const rows = await loadDecisions()
                    if (cancelled) return
                    applyRows(rows)
                    setError(null)
                    setDeepNotice(rows.length ? '' : COACH_DEEP_EMPTY)
                    setLoading(false)
                    return
                }

                const rows = await loadDecisions()
                if (cancelled) return
                applyRows(rows)
                if (preserveError) jobErrorHold.current = false
                else setError(null)
                setLoading(false)
            } catch (err) {
                if (!cancelled) {
                    jobErrorHold.current = true
                    setError(err.message)
                    setLoading(false)
                    setDeepJob(null)
                }
            }
        }

        if (!activeJob) setLoading(true)
        poll()
        return () => {
            cancelled = true
            if (timer) clearTimeout(timer)
        }
    }, [gameId, loadDecisions, deepJob])

    useEffect(() => {
        if (!selectedId) {
            setDetail(null)
            return
        }
        getDecision(selectedId)
            .then(setDetail)
            .catch((err) => setError(err.message))
    }, [selectedId])

    const pack = detail?.review_pack
    const povChoices = useMemo(() => coachPovChoices(gameMeta), [gameMeta])
    const resolvedPov = coachPovSelection(gameMeta, povUsername)
    const selectedPovColor = coachPovColor(gameMeta, resolvedPov)
    const playerColor = selectedPovColor || resolveCoachPlayerColor(gameMeta, pack)
    const waitingDeep = deepRunning || Boolean(deepJob && deepJob.gameId === gameId)
    const subtitleGame = gameMeta
        ? {
              ...gameMeta,
              player_username: resolvedPov || gameMeta.player_username,
              player_color: selectedPovColor || gameMeta.player_color,
          }
        : null

    useEffect(() => {
        setPovUsername(coachPovSelection(gameMeta))
    }, [
        gameId,
        gameMeta?.player_username,
        gameMeta?.white_player,
        gameMeta?.black_player,
    ])

    const runDeepAnalysis = async () => {
        const username = resolvedPov.trim()
        if (!gameId || !username || deepRunning || (deepJob && deepJob.gameId === gameId)) return
        setDeepRunning(true)
        setError(null)
        try {
            const job = await createAnalysisJob([String(gameId)], username)
            setGameMeta((prev) =>
                prev
                    ? {
                          ...prev,
                          player_username: username,
                          player_color: coachPovColor(prev, username) || prev.player_color,
                      }
                    : prev,
            )
            setDeepNotice('')
            setDeepJob(job?.id ? { id: job.id, gameId } : null)
            if (!job?.id) {
                setError('No se pudo identificar el análisis profundo.')
            }
        } catch (err) {
            setError(err.message || 'No se pudo encolar el análisis profundo.')
        } finally {
            setDeepRunning(false)
        }
    }

    const topAlerts = (
        <>
            {error && (
                <Alert severity="error" sx={{ mb: 2 }}>
                    {String(error)}
                </Alert>
            )}
            {waitingDeep ? (
                <Alert severity="info" icon={<CircularProgress size={18} />} sx={{ mb: 2 }}>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                        <Typography variant="body2">
                            Análisis profundo en curso. Esta pantalla sigue el trabajo pedido (sigue en el servidor si salís).
                        </Typography>
                        <Button
                            size="small"
                            variant="outlined"
                            onClick={cancelDeepWait}
                            sx={{ alignSelf: 'flex-start' }}
                        >
                            Dejar de esperar aquí
                        </Button>
                    </Box>
                </Alert>
            ) : null}
            {!waitingDeep && deepNotice ? (
                <Alert severity="info" sx={{ mb: 2 }}>
                    {deepNotice}
                </Alert>
            ) : null}
            {loading && !decisions.length && !waitingDeep ? (
                <Alert severity="info" sx={{ mb: 2 }}>
                    Partida importada. Elegí el POV y ejecutá el análisis profundo con el icono bajo el tablero.
                </Alert>
            ) : null}
        </>
    )

    const decisionsPanel = (
        <>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.5, mb: 0.5 }}>
                <Typography variant="subtitle2">Jugadas críticas</Typography>
                <Tooltip title="Criterio del listado">
                    <IconButton
                        size="small"
                        aria-label="Criterio de las jugadas críticas"
                        onClick={() => setCriterionOpen(true)}
                    >
                        <HelpOutline fontSize="small" />
                    </IconButton>
                </Tooltip>
            </Box>
            <Dialog
                open={criterionOpen}
                onClose={() => setCriterionOpen(false)}
                fullWidth
                maxWidth="sm"
            >
                <DialogTitle>Criterio de las jugadas críticas</DialogTitle>
                <DialogContent>
                    {COACH_CRITICALITY_REFERENCE.map((item) => (
                        <Box key={item.title} sx={{ mb: 1.5 }}>
                            <Typography variant="subtitle2">{item.title}</Typography>
                            <Typography variant="body2" color="text.secondary">
                                {item.body}
                            </Typography>
                        </Box>
                    ))}
                </DialogContent>
            </Dialog>
            <Paper sx={{ maxHeight: 180, overflow: 'auto', mb: 2 }}>
                <List dense>
                    {decisions.map((d) => (
                        <ListItemButton
                            key={d.id}
                            selected={d.id === selectedId}
                            onClick={() => {
                                setSelectedId(d.id)
                                if (typeof d.ply === 'number' && treeRoot?.fen) {
                                    const path = mainLinePathForPlyCount(d.ply)
                                    if (getNodeAtPath(treeRoot, path)) {
                                        setCursorPath(path)
                                    }
                                }
                            }}
                        >
                            <ListItemText
                                primary={`${d.review_pack?.move_number ?? '?'}. ${d.review_pack?.played_move?.san ?? `ply ${d.ply}`}`}
                                secondary={criticalitySummary(d) || 'Sin puntaje'}
                            />
                        </ListItemButton>
                    ))}
                    {!decisions.length && !loading && (
                        <ListItemText
                            sx={{ p: 2 }}
                            primary="Sin análisis profundo aún."
                            secondary="Elegí el POV y usá el icono bajo el tablero."
                        />
                    )}
                </List>
            </Paper>
        </>
    )

    const previousId = study?.index > 0 ? study.chapters[study.index - 1]?.game_id : null
    const nextId =
        study && study.index < study.chapters.length - 1
            ? study.chapters[study.index + 1]?.game_id
            : null
    const analysisStudyName =
        String(study?.study_name || '').trim() ||
        String(studyNameFromSingleGame(gameMeta?.pgn) || '').trim()
    const studyRail = study ? (
        <Paper sx={{ p: 1.5 }}>
            {studyError ? (
                <Alert severity="error" sx={{ mb: 1 }}>
                    {studyError}
                </Alert>
            ) : null}
            <CoachStudyContext
                key={`${study.study_name}:${study.index}`}
                study={study}
                onRename={renameStudy}
                onRenameChapter={renameChapter}
            />
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1 }}>
                <CoachStudyChapterButtons
                    study={study}
                    disabled={navBusy}
                    onPrevious={() => openChapter(previousId)}
                    onNext={() => openChapter(nextId)}
                />
                <Button size="small" onClick={() => setChaptersOpen((open) => !open)}>
                    {chaptersOpen ? 'Ocultar capítulos' : 'Mostrar capítulos'}
                </Button>
            </Box>
            <Collapse in={chaptersOpen}>
                <CoachStudyChapterList
                    study={study}
                    disabled={navBusy}
                    onOpen={openChapter}
                    onRenameChapter={renameChapter}
                    onDeleteChapter={deleteChapter}
                    onReorderChapters={reorderChapters}
                />
            </Collapse>
        </Paper>
    ) : null
    const fullscreenChapterBar = study ? (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography variant="caption" noWrap>
                {study.study_name} · {chapterPositionLabel(study.index, study.chapters.length)}
            </Typography>
            <CoachStudyChapterButtons
                study={study}
                disabled={navBusy}
                onPrevious={() => openChapter(previousId)}
                onNext={() => openChapter(nextId)}
            />
            <Button size="small" onClick={() => setChaptersOpen((open) => !open)}>
                Capítulos
            </Button>
        </Box>
    ) : null

    return (
        <CoachStudyWorkspace
            title="Coach — Análisis de partida"
            subtitle={
                gameMeta ? (
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                        {lastGame ? 'Última partida: ' : ''}
                        {formatCoachGameDescription(subtitleGame)}
                    </Typography>
                ) : null
            }
            treeRoot={treeRoot}
            setTreeRoot={setTreeRoot}
            cursorPath={cursorPath}
            setCursorPath={setCursorPath}
            playerColor={playerColor}
            gameMeta={gameMeta}
            onGameMetaChange={setGameMeta}
            gameId={gameId}
            returnTo={returnTo}
            backLabel={
                returnTo === '/coach/estudios'
                    ? '← Volver a Estudios'
                    : '← Volver a Coach — Partidas'
            }
            importBanner={importBanner}
            showCoachSubNav
            showMentalTab
            reviewCritical={
                detail
                    ? {
                          detail,
                          pack,
                          onExit: () => {
                              setSelectedId(null)
                              setDetail(null)
                          },
                          stockfishDepth: gameMeta?.stockfish_depth,
                          stockfishMultipv: gameMeta?.stockfish_multipv,
                      }
                    : null
            }
            topAlerts={topAlerts}
            decisionsPanel={decisionsPanel}
            studyRail={studyRail}
            studyName={analysisStudyName}
            studyChapterCount={study?.chapters?.length || 0}
            blankGameDisabled={loading}
            fullscreenChapterBar={fullscreenChapterBar}
            fullscreenChapterList={
                study && chaptersOpen ? (
                    <CoachStudyChapterList
                        study={study}
                        disabled={navBusy}
                        onOpen={openChapter}
                        onRenameChapter={renameChapter}
                        onDeleteChapter={deleteChapter}
                        onReorderChapters={reorderChapters}
                    />
                ) : null
            }
            deepAnalysis={{
                onRun: runDeepAnalysis,
                running: waitingDeep,
                disabled: !resolvedPov.trim() || waitingDeep,
                povChoices,
                povUsername: resolvedPov,
                onPovChange: setPovUsername,
            }}
        />
    )
}
