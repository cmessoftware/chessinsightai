import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
    Alert,
    Box,
    Button,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Grid,
    FormControl,
    IconButton,
    InputLabel,
    MenuItem,
    Paper,
    Select,
    Tab,
    Tabs,
    TextField,
    Tooltip,
    Typography,
} from '@mui/material'
import {
    FirstPage,
    FlipCameraAndroid,
    Fullscreen,
    LastPage,
    NavigateBefore,
    NavigateNext,
    BarChart,
    PowerSettingsNew,
    QueryStats,
} from '@mui/icons-material'
import CoachBoardFullscreenOverlay from './CoachBoardFullscreenOverlay.jsx'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import ChessinsightBoard from '../chess/ChessinsightBoard.jsx'
import CoachFenPieceEditor from './CoachFenPieceEditor.jsx'
import CoachCapturedPiecesStack from './CoachCapturedPiecesBar.jsx'
import CoachCurrentFenBar from './CoachCurrentFenBar.jsx'
import CoachChessStatisticsPanel from './CoachChessStatisticsPanel.jsx'
import CoachPgnMoveList from './CoachPgnMoveList.jsx'
import { CoachConfirmBadge } from './coachPanelStatus.jsx'
import Mental1600Panel from './Mental1600Panel.jsx'
import MentalHumanReviewForm from './MentalHumanReviewForm.jsx'
import EngineMultipvPanel from './EngineMultipvPanel.jsx'
import AdvancedMoveAnalysisPanel from './AdvancedMoveAnalysisPanel.jsx'
import LiveEnginePanel from './LiveEnginePanel.jsx'
import CoachEvalChartCollapsible from './CoachEvalChartCollapsible.jsx'
import CoachEvalBar from './CoachEvalBar.jsx'
import { EVAL_BAR_SLOT_PX } from '../../utils/coachEvalBar.js'
import CoachPlyAnnotationPanel from './CoachPlyAnnotationPanel.jsx'
import CoachManualAnalysisCheckbox from './CoachManualAnalysisCheckbox.jsx'
import CoachExternalReferences from './CoachExternalReferences.jsx'
import CoachMoveGlyph from './CoachMoveGlyph.jsx'
import CoachPromotionPicker from './CoachPromotionPicker.jsx'
import { formatCoachGameDescription } from '../../utils/coachGameDisplay.js'
import { promotionChoicesForMove } from '../../utils/coachPromotion.js'
import { buildMainLineEvalCpSeries, mainLinePlyFromCursorPath } from '../../utils/coachEvalCpSeries.js'
import { wasmEvalSeriesHasPoints } from '../../utils/coachWasmEvalCache.js'
import { useLiveStockfishAnalysis } from '../../hooks/useLiveStockfishAnalysis.js'
import { usePgnEvalCache } from '../../hooks/usePgnEvalCache.js'
import { usePgnMoveClassification } from '../../hooks/usePgnMoveClassification.js'
import {
    usePlyAnnotationsHydration,
    usePlyAnnotationsPersist,
} from '../../hooks/useSyncPlyClassificationPersistence.js'
import { useMental1600Assessment } from '../../hooks/useMental1600Assessment.js'
import { describeMentalDecisionContext } from '../../utils/mentalDecisionContext.js'
import { pathKeyFromPath } from '../../utils/coachPlyClassification.js'
import { MENTAL_MODEL_RULES_VERSION } from '../../utils/coachMental1600.js'
import { sideToMoveFromFen } from '../../utils/mentalHumanReview.js'
import { BETA_LABEL } from '../../utils/productBrand.js'
import { usePgnKeyboardNav } from '../../hooks/usePgnKeyboardNav.js'
import {
    loadSquareCirclesForScope,
    saveSquareCirclesForScope,
    setSquareCirclesForPath,
    squareCirclesForPath,
} from '../../utils/coachBoardSquareCircles.js'
import { parseMoverEloFromGame } from '../../utils/coachPlayerElo.js'
import { mainLineSignature } from '../../utils/coachClassificationSessionCache.js'
import {
    applyPlyUserAnnotationPatch,
    getPlyUserAnnotation,
    loadPlyUserAnnotationsForScope,
    savePlyUserAnnotationsForScope,
} from '../../utils/coachPlyUserAnnotations.js'
import { uciDestinationSquare } from '../../utils/coachMoveGlyph.js'
import { saveCoachAnalysisCursor } from '../../utils/coachLastGameSession.js'
import {
    buildStudyPgnFromTree,
    studyPgnMatchesTree,
} from '../../utils/coachPgnTreeParse.js'
import { ensurePgnGameTerminator } from '../../utils/pgnHeaders.js'
import {
    buildPositionStudyPgnFromTree,
    normalizePositionStudyName,
    suggestForkStudyName,
} from '../../utils/coachPositionStudyPgn.js'
import {
    createCoachGameFromPosition,
    patchCoachGameStudyPgn,
    parseApiDetail,
} from '../../services/module07Service.js'
import { useCoachStudyPersistence } from '../../hooks/useCoachStudyPersistence.js'
import CoachNewGameDialog from './CoachNewGameDialog.jsx'
import { flushCoachStudySave } from '../../utils/coachStudySaveGate.js'
import { clearCoachStudyDraft } from '../../utils/coachStudyDraftSession.js'
import { computeCapturedPiecesFromTree } from '../../utils/coachCapturedPieces.js'
import {
    applyMoveAtPath,
    countMainLinePlies,
    deleteLeafMoveAtPath,
    deleteVariationAtPath,
    demoteMainLineAtPath,
    forkStudyTreeAtPath,
    promotePathToMainLine,
    getNodeAtPath,
    lastUciForPath,
    moveNumberFromPlyCount,
    pathStepBack,
    pathStepForward,
    pathToBranchEnd,
    truncateLineForward,
    truncateTouchesImportedMoves,
    withPgnCommentAtPath,
} from '../../utils/coachVariationTree.js'

/**
 * Tablero interactivo + motor live + clasificación CA + lista PGN (partida o posición FEN).
 */
export default function CoachStudyWorkspace({
    title,
    subtitle = null,
    treeRoot,
    setTreeRoot,
    cursorPath,
    setCursorPath,
    playerColor,
    boardOrientation = null,
    gameMeta = null,
    gameId = null,
    returnTo,
    importBanner = null,
    showCoachSubNav = false,
    backLabel = '← Volver',
    reviewCritical = null,
    showMentalTab = false,
    decisionsPanel = null,
    topAlerts = null,
    deepAnalysis = null,
    persistClassification = true,
    embedded = false,
    rootPositionLabel = 'Posición inicial',
    sourcePgn = null,
    onGameMetaChange = null,
    pgmPlayShell = false,
    lockBoardOrientation = false,
    pgmBoardViewOnly = true,
    onPgmBoardMove = null,
    boardOverlay = null,
    studyRail = null,
    fullscreenChapterBar = null,
    fullscreenChapterList = null,
    studyName = '',
    studyChapterCount = 0,
    blankGameDisabled = false,
    positionSetup = false,
    setupFen = '',
    setupEditorKey = 0,
    onSetupFenChange = null,
}) {
    const orientationLocked = pgmPlayShell || lockBoardOrientation
    const [boardOrientationOverride, setBoardOrientationOverride] = useState(null)
    const orientation = orientationLocked
        ? boardOrientation ?? playerColor
        : boardOrientationOverride ?? boardOrientation ?? playerColor
    const [tab, setTab] = useState(0)
    const [lightClassificationOn, setLightClassificationOn] = useState(false)
    const [evalBarVisible, setEvalBarVisible] = useState(false)
    const boardColumnRef = useRef(null)
    const boardKeyboardRef = useRef(null)
    const [boardWidth, setBoardWidth] = useState(420)
    const [pendingPgnAction, setPendingPgnAction] = useState(null)
    const [pendingPromotion, setPendingPromotion] = useState(null)
    const pendingPromotionRef = useRef(null)
    const [plyUserByPathKey, setPlyUserByPathKey] = useState({})
    const [saveStudyBusy, setSaveStudyBusy] = useState(false)
    const [saveStudyMessage, setSaveStudyMessage] = useState(null)
    const [forkDialogOpen, setForkDialogOpen] = useState(false)
    const [forkStudyName, setForkStudyName] = useState('')
    const [forkBusy, setForkBusy] = useState(false)
    const [forkError, setForkError] = useState(null)
    const [boardFullscreen, setBoardFullscreen] = useState(false)
    const [fullscreenPgnVisible, setFullscreenPgnVisible] = useState(true)
    const [squareCirclesByPath, setSquareCirclesByPath] = useState({})
    const [creatingBlank, setCreatingBlank] = useState(false)
    const [blankGameError, setBlankGameError] = useState(null)
    const [newGameOpen, setNewGameOpen] = useState(false)
    const navigate = useNavigate()

    const effectiveSourcePgn = sourcePgn ?? gameMeta?.pgn ?? null

    const studyDirty = useMemo(() => {
        if (!gameId || !effectiveSourcePgn || !treeRoot?.children?.length) {
            return false
        }
        return !studyPgnMatchesTree(effectiveSourcePgn, treeRoot, effectiveSourcePgn, {
            result: gameMeta?.result ?? null,
            plyUserByPathKey,
        })
    }, [gameId, effectiveSourcePgn, treeRoot, gameMeta?.result, plyUserByPathKey])

    const handleSaveStudy = useCallback(async () => {
        if (!gameId || !effectiveSourcePgn || saveStudyBusy) return
        setSaveStudyBusy(true)
        setSaveStudyMessage(null)
        try {
            const pgnText = buildStudyPgnFromTree(treeRoot, effectiveSourcePgn, {
                result: gameMeta?.result ?? null,
                plyUserByPathKey,
            })
            const updated = await patchCoachGameStudyPgn(gameId, pgnText)
            if (onGameMetaChange) {
                onGameMetaChange({
                    ...(gameMeta || {}),
                    ...updated,
                    pgn: updated?.pgn ?? pgnText,
                })
            }
            clearCoachStudyDraft(gameId)
            setSaveStudyMessage('Estudio guardado en la partida.')
        } catch (err) {
            setSaveStudyMessage(parseApiDetail(err))
        } finally {
            setSaveStudyBusy(false)
        }
    }, [
        gameId,
        effectiveSourcePgn,
        saveStudyBusy,
        treeRoot,
        gameMeta?.result,
        plyUserByPathKey,
        onGameMetaChange,
        gameMeta,
    ])

    const openForkPositionDialog = useCallback(() => {
        if (!gameId || !treeRoot?.fen) return
        setForkStudyName(suggestForkStudyName(effectiveSourcePgn, cursorPath))
        setForkError(null)
        setForkDialogOpen(true)
    }, [gameId, treeRoot?.fen, effectiveSourcePgn, cursorPath])

    const confirmForkPositionToCatalog = useCallback(async () => {
        if (!gameId || forkBusy) return
        setForkBusy(true)
        setForkError(null)
        try {
            const nameOk = normalizePositionStudyName(forkStudyName)
            if (!nameOk.ok) {
                setForkError(nameOk.error)
                return
            }
            const forked = forkStudyTreeAtPath(treeRoot, cursorPath)
            if (!forked.ok) {
                setForkError(forked.error)
                return
            }
            const built = buildPositionStudyPgnFromTree(forked.treeRoot, {
                studyName: nameOk.studyName,
            })
            if (!built.ok) {
                setForkError(built.error)
                return
            }
            const game = await createCoachGameFromPosition(built.pgn)
            setForkDialogOpen(false)
            navigate(`/coach/games/${game.id}/analysis`)
        } catch (err) {
            setForkError(parseApiDetail(err))
        } finally {
            setForkBusy(false)
        }
    }, [gameId, forkBusy, forkStudyName, treeRoot, cursorPath, navigate])

    const handleSourcePgnChange = useCallback(
        async (nextPgn) => {
            const options = {
                result: gameMeta?.result ?? null,
                plyUserByPathKey,
            }
            const treeIsThisGame =
                gameMeta?.id &&
                String(gameMeta.id) === String(gameId) &&
                gameMeta.pgn &&
                studyPgnMatchesTree(gameMeta.pgn, treeRoot, gameMeta.pgn, options)
            const pgnText = ensurePgnGameTerminator(
                treeIsThisGame
                    ? buildStudyPgnFromTree(treeRoot, nextPgn, options)
                    : nextPgn,
            )
            if (onGameMetaChange) {
                onGameMetaChange({
                    ...(gameMeta || {}),
                    pgn: pgnText,
                })
            }
            if (!gameId) return
            try {
                const updated = await patchCoachGameStudyPgn(gameId, pgnText)
                if (onGameMetaChange) {
                    onGameMetaChange({
                        ...(gameMeta || {}),
                        ...updated,
                        pgn: updated?.pgn ?? pgnText,
                    })
                }
            } catch (err) {
                if (onGameMetaChange) onGameMetaChange(gameMeta)
                throw new Error(parseApiDetail(err))
            }
        },
        [treeRoot, gameMeta, plyUserByPathKey, onGameMetaChange, gameId],
    )

    const startBlankGame = useCallback(async () => {
        setCreatingBlank(true)
        setBlankGameError(null)
        try {
            const saved = await flushCoachStudySave()
            if (!saved.ok) {
                setBlankGameError(saved.error || 'No se pudo guardar el capítulo actual.')
                return
            }
            setNewGameOpen(true)
        } catch (err) {
            setBlankGameError(parseApiDetail(err))
        } finally {
            setCreatingBlank(false)
        }
    }, [])

    useCoachStudyPersistence({
        gameId,
        treeRoot,
        effectiveSourcePgn,
        gameMeta,
        plyUserByPathKey,
        onGameMetaChange,
    })

    const plyUserAnnotationScopeKey = useMemo(() => {
        if (gameId) return String(gameId)
        if (!treeRoot?.fen) return null
        return `local:${mainLineSignature(treeRoot)}`
    }, [gameId, treeRoot])

    useEffect(() => {
        if (!plyUserAnnotationScopeKey) {
            setPlyUserByPathKey({})
            setSquareCirclesByPath({})
            return
        }
        setPlyUserByPathKey(loadPlyUserAnnotationsForScope(plyUserAnnotationScopeKey))
        setSquareCirclesByPath(loadSquareCirclesForScope(plyUserAnnotationScopeKey))
    }, [plyUserAnnotationScopeKey])

    const squareCircles = squareCirclesForPath(squareCirclesByPath, cursorPath)

    const handleSquareCirclesChange = useCallback(
        (marks) => {
            setSquareCirclesByPath((prev) => {
                const next = setSquareCirclesForPath(prev, cursorPath, marks)
                if (plyUserAnnotationScopeKey) {
                    saveSquareCirclesForScope(plyUserAnnotationScopeKey, next)
                }
                return next
            })
        },
        [cursorPath, plyUserAnnotationScopeKey],
    )

    const handlePlyUserAnnotationChange = useCallback(
        (path, patch) => {
            if (!plyUserAnnotationScopeKey || !path?.length) return
            setPlyUserByPathKey((prev) => {
                const next = applyPlyUserAnnotationPatch(prev, path, patch)
                savePlyUserAnnotationsForScope(plyUserAnnotationScopeKey, next)
                return next
            })
        },
        [plyUserAnnotationScopeKey],
    )

    const handlePgnCommentChange = useCallback(
        (path, comment) => {
            setTreeRoot((prev) => withPgnCommentAtPath(prev, path, comment))
            if (!plyUserAnnotationScopeKey || !path?.length) return
            setPlyUserByPathKey((prev) => {
                if (!getPlyUserAnnotation(prev, path)?.comment) return prev
                const next = applyPlyUserAnnotationPatch(prev, path, { comment: null })
                savePlyUserAnnotationsForScope(plyUserAnnotationScopeKey, next)
                return next
            })
        },
        [plyUserAnnotationScopeKey, setTreeRoot],
    )

    const pack = reviewCritical?.pack
    const criticalMode = Boolean(reviewCritical?.detail?.fen_before)

    useEffect(() => {
        setBoardOrientationOverride(null)
    }, [gameId, playerColor])

    useEffect(() => {
        if (gameId) saveCoachAnalysisCursor(gameId, cursorPath)
    }, [gameId, cursorPath])

    useEffect(() => {
        setLightClassificationOn(false)
    }, [gameId])

    const flipBoard = useCallback(() => {
        if (orientationLocked) return
        setBoardOrientationOverride((prev) => {
            const current = prev ?? boardOrientation ?? playerColor
            return current === 'white' ? 'black' : 'white'
        })
    }, [boardOrientation, orientationLocked, playerColor])

    useEffect(() => {
        const el = boardColumnRef.current
        if (!el || typeof ResizeObserver === 'undefined') {
            return undefined
        }
        const measure = () => {
            const columnW = el.clientWidth
            const vhCap =
                typeof window !== 'undefined' ? Math.floor(window.innerHeight * 0.52) : 480
            const widthCap = 480
            const barSlot = evalBarVisible && !pgmPlayShell ? EVAL_BAR_SLOT_PX : 0
            const w = Math.min(widthCap, columnW - 16 - barSlot, vhCap)
            setBoardWidth(Math.max(280, w))
        }
        measure()
        const observer = new ResizeObserver(measure)
        observer.observe(el)
        window.addEventListener('resize', measure)
        return () => {
            observer.disconnect()
            window.removeEventListener('resize', measure)
        }
    }, [evalBarVisible, pgmPlayShell])

    const exitCritical = useCallback(() => {
        reviewCritical?.onExit?.()
    }, [reviewCritical])

    const cursorNode = getNodeAtPath(treeRoot, cursorPath)
    const cursorSan = cursorPath?.length ? cursorNode?.san : null

    const cursorMoverElo = useMemo(() => {
        if (!cursorPath?.length) return null
        const parentPath = cursorPath.slice(0, -1)
        const parent = getNodeAtPath(treeRoot, parentPath)
        const stm = (parent?.fen?.split(/\s+/)[1] || 'w').toLowerCase()
        const mover = stm === 'b' ? 'black' : 'white'
        return parseMoverEloFromGame(gameMeta, mover)
    }, [cursorPath, treeRoot, gameMeta])

    const boardFen = positionSetup
        ? setupFen
        : criticalMode
          ? reviewCritical.detail.fen_before
          : cursorNode.fen
    const capturedPieces = useMemo(
        () => computeCapturedPiecesFromTree(treeRoot, cursorPath),
        [treeRoot, cursorPath],
    )
    const lastMove = criticalMode
        ? pack?.played_move?.uci
        : lastUciForPath(treeRoot, cursorPath)

    const mainLinePlies = countMainLinePlies(treeRoot)
    const canStepForward = getNodeAtPath(treeRoot, cursorPath).children?.length > 0

    const moveLabel = useMemo(() => {
        if (criticalMode) return null
        const current = moveNumberFromPlyCount(cursorPath.length)
        const total = moveNumberFromPlyCount(mainLinePlies)
        return `Jugada ${current} / ${total}`
    }, [criticalMode, cursorPath.length, mainLinePlies])

    const goToPath = useCallback(
        (path) => {
            exitCritical()
            setCursorPath(path)
        },
        [exitCritical, setCursorPath],
    )

    const stepBack = useCallback(() => {
        if (cursorPath.length <= 0) return
        goToPath(pathStepBack(cursorPath))
    }, [cursorPath, goToPath])

    const stepForward = useCallback(() => {
        if (!canStepForward) return
        goToPath(pathStepForward(treeRoot, cursorPath))
    }, [canStepForward, cursorPath, goToPath, treeRoot])

    const stepFirst = useCallback(() => {
        goToPath([])
    }, [goToPath])

    const stepLast = useCallback(() => {
        goToPath(pathToBranchEnd(treeRoot, cursorPath))
    }, [cursorPath, goToPath, treeRoot])

    usePgnKeyboardNav({
        enabled: !criticalMode,
        targetRef: boardKeyboardRef,
        onPrev: stepBack,
        onNext: stepForward,
        onFirst: stepFirst,
        onLast: stepLast,
    })

    const focusBoardRegion = useCallback(() => {
        boardKeyboardRef.current?.focus({ preventScroll: true })
    }, [])

    const applyBoardMove = useCallback(
        (from, to, promotion) => {
            const result = applyMoveAtPath(treeRoot, cursorPath, { from, to, promotion })
            if (!result) return false
            exitCritical()
            setTreeRoot(result.tree)
            setCursorPath(result.path)
            return true
        },
        [treeRoot, cursorPath, exitCritical, setTreeRoot, setCursorPath],
    )

    const pgmInteractive = pgmPlayShell && typeof onPgmBoardMove === 'function'
    const boardViewOnly =
        positionSetup ||
        criticalMode ||
        (pgmPlayShell ? (pgmInteractive ? pgmBoardViewOnly : true) : false)

    const handleBoardMove = useCallback(
        ({ from, to }) => {
            if (criticalMode) return false
            const choices = promotionChoicesForMove(boardFen, from, to)
            if (choices.length > 0) {
                const pending = { from, to, choices }
                pendingPromotionRef.current = pending
                setPendingPromotion(pending)
                return false
            }
            if (pgmInteractive) {
                if (pgmBoardViewOnly) return false
                return onPgmBoardMove({ from, to }) === true
            }
            return applyBoardMove(from, to)
        },
        [
            boardFen,
            criticalMode,
            applyBoardMove,
            pgmInteractive,
            pgmBoardViewOnly,
            onPgmBoardMove,
        ],
    )

    const handlePromotionSelect = useCallback(
        (piece) => {
            const pending = pendingPromotionRef.current
            if (!pending) return
            if (pgmInteractive && !pgmBoardViewOnly) {
                onPgmBoardMove({ from: pending.from, to: pending.to, promotion: piece })
            } else {
                applyBoardMove(pending.from, pending.to, piece)
            }
            pendingPromotionRef.current = null
            setPendingPromotion(null)
        },
        [applyBoardMove, onPgmBoardMove, pgmBoardViewOnly, pgmInteractive],
    )

    const cancelPendingPromotion = useCallback(() => {
        pendingPromotionRef.current = null
        setPendingPromotion(null)
    }, [])

    useEffect(() => {
        pendingPromotionRef.current = null
        setPendingPromotion(null)
    }, [cursorPath, gameId])

    const executeDeleteVariation = useCallback(
        (path) => {
            const result = deleteVariationAtPath(treeRoot, path)
            if (!result) return
            setTreeRoot(result.tree)
            setCursorPath(result.path)
        },
        [treeRoot, setTreeRoot, setCursorPath],
    )

    const requestDeleteVariation = useCallback((path) => {
        if (!path?.length) return
        setPendingPgnAction({
            kind: 'deleteVariation',
            path,
            message: '¿Quitar esta variante (rama completa)?',
            confirmLabel: 'Quitar variante',
        })
    }, [])

    const pathHasContinuations = useCallback(
        (path) => {
            if (!path?.length) return false
            const node = getNodeAtPath(treeRoot, path)
            return Boolean(node?.children?.length)
        },
        [treeRoot],
    )

    const executeTruncateForward = useCallback(
        (path) => {
            if (!path?.length) return
            const result = truncateLineForward(treeRoot, path)
            if (!result) return
            setTreeRoot(result.tree)
            setCursorPath(result.path)
        },
        [treeRoot, setTreeRoot, setCursorPath],
    )

    const requestTruncateForward = useCallback(
        (path) => {
            if (!path?.length || !pathHasContinuations(path)) return
            const inVariation = path.some((idx) => idx > 0)
            const touchesImport = truncateTouchesImportedMoves(treeRoot, path)
            let message
            if (inVariation) {
                message =
                    '¿Borrar las jugadas restantes de esta rama (y subvariantes) desde aquí?'
            } else if (touchesImport) {
                message =
                    '¿Borrar todas las jugadas desde aquí en adelante? Se eliminará parte de la partida importada y sus variantes.'
            } else {
                message =
                    '¿Borrar todas las jugadas y subvariantes desde esta posición en adelante?'
            }
            setPendingPgnAction({
                kind: 'truncate',
                path,
                message,
                confirmLabel: 'Sí, borrar',
            })
        },
        [treeRoot, pathHasContinuations],
    )

    const executeDeleteVariationMove = useCallback(
        (path) => {
            const result = deleteLeafMoveAtPath(treeRoot, path)
            if (!result) return
            setTreeRoot(result.tree)
            setCursorPath(result.path)
        },
        [treeRoot, setTreeRoot, setCursorPath],
    )

    const requestDeleteVariationMove = useCallback((path) => {
        if (!path?.length) return
        const inVariation = path.some((idx) => idx > 0)
        setPendingPgnAction({
            kind: 'deleteVariationMove',
            path,
            message: inVariation
                ? '¿Borrar esta jugada de la variante?'
                : '¿Borrar esta jugada?',
            confirmLabel: 'Borrar jugada',
        })
    }, [])

    const executePromoteToMainLine = useCallback(
        (path) => {
            const result = promotePathToMainLine(treeRoot, path)
            if (!result) return
            setTreeRoot(result.tree)
            setCursorPath(result.path)
        },
        [treeRoot, setTreeRoot, setCursorPath],
    )

    const requestPromoteToMainLine = useCallback((path) => {
        if (!path?.length) return
        setPendingPgnAction({
            kind: 'promoteMainLine',
            path,
            message: '¿Pasar esta variante a la línea principal?',
            confirmLabel: 'Pasar a línea principal',
        })
    }, [])

    const executeDemoteMainLine = useCallback(
        (path) => {
            const result = demoteMainLineAtPath(treeRoot, path)
            if (!result) return
            setTreeRoot(result.tree)
            setCursorPath(result.path)
        },
        [treeRoot, setTreeRoot, setCursorPath],
    )

    const requestDemoteMainLine = useCallback((path) => {
        if (!path?.length) return
        setPendingPgnAction({
            kind: 'demoteMainLine',
            path,
            message:
                '¿Pasar esta jugada y lo que sigue a variante secundaria? La otra línea de esta posición queda como principal.',
            confirmLabel: 'Pasar a variante',
        })
    }, [])

    const confirmPendingPgnAction = useCallback(() => {
        if (!pendingPgnAction) return
        const { kind, path } = pendingPgnAction
        if (kind === 'deleteVariation') executeDeleteVariation(path)
        else if (kind === 'deleteVariationMove') executeDeleteVariationMove(path)
        else if (kind === 'promoteMainLine') executePromoteToMainLine(path)
        else if (kind === 'demoteMainLine') executeDemoteMainLine(path)
        else executeTruncateForward(path)
        setPendingPgnAction(null)
    }, [
        pendingPgnAction,
        executeDeleteVariation,
        executeDeleteVariationMove,
        executePromoteToMainLine,
        executeDemoteMainLine,
        executeTruncateForward,
    ])

    const cancelPendingPgnAction = useCallback(() => {
        setPendingPgnAction(null)
    }, [])

    const { evalByFen, scoreByFen, setEvalForFen } = usePgnEvalCache(treeRoot, playerColor, {
        prefetchDepth: 10,
        prefetchEnabled: tab === 0 && lightClassificationOn,
        gameId,
    })

    const classificationDepth = 12
    const classificationMultipv = 3

    const classificationEloKey = useMemo(
        () => `${gameMeta?.white_elo ?? ''}|${gameMeta?.black_elo ?? ''}`,
        [gameMeta?.white_elo, gameMeta?.black_elo],
    )

    const classificationEnabled = Boolean(treeRoot?.fen && countMainLinePlies(treeRoot) > 0)

    const { hydrateReady: classificationHydrateReady } = usePlyAnnotationsHydration(treeRoot, {
        gameId,
        depth: classificationDepth,
        multipv: classificationMultipv,
        eloKey: classificationEloKey,
        enabled: Boolean(gameId && treeRoot?.fen),
    })

    const { classificationByPathKey, progress: classificationProgress } = usePgnMoveClassification(
        treeRoot,
        playerColor,
        {
            enabled: classificationHydrateReady && classificationEnabled && lightClassificationOn,
            depth: classificationDepth,
            multipv: classificationMultipv,
            cursorPath,
            gameMeta,
            gameId,
            persistSessionCache: persistClassification && Boolean(gameId),
        },
    )

    usePlyAnnotationsPersist(treeRoot, {
        gameId,
        depth: classificationDepth,
        multipv: classificationMultipv,
        byPathKey: classificationByPathKey,
        progress: classificationProgress,
        enabled: Boolean(gameId && treeRoot?.fen && lightClassificationOn),
    })

    const liveDepth = 14
    const liveMultipv = 2

    const liveEngine = useLiveStockfishAnalysis(boardFen, {
        enabled:
            tab === 0 &&
            Boolean(boardFen) &&
            !positionSetup &&
            !pgmPlayShell &&
            (lightClassificationOn || evalBarVisible),
        depth: liveDepth,
        multipv: liveMultipv,
    })

    useEffect(() => {
        if (liveEngine.status === 'ready' && liveEngine.lines?.[0]?.player_score && boardFen) {
            setEvalForFen(boardFen, liveEngine.lines[0].player_score)
        }
    }, [liveEngine.status, liveEngine.lines, boardFen, setEvalForFen])

    const evalCpSeries = useMemo(
        () => buildMainLineEvalCpSeries(treeRoot, scoreByFen),
        [treeRoot, scoreByFen],
    )
    const showEvalChart =
        !pgmPlayShell && (lightClassificationOn || wasmEvalSeriesHasPoints(evalCpSeries))
    const evalChartCursorPly = useMemo(() => mainLinePlyFromCursorPath(cursorPath), [cursorPath])

    const pgnResultLabel = useMemo(() => {
        if (!gameMeta?.result) return null
        const r = String(gameMeta.result).trim()
        if (r === '1-0') return '1-0 (blancas)'
        if (r === '0-1') return '0-1 (negras)'
        if (r === '1/2-1/2') return 'Tablas'
        if (r === '*') return 'En curso / sin resultado'
        return r
    }, [gameMeta?.result])

    const mental1600View = useMental1600Assessment({
        treeRoot,
        cursorPath,
        playerColor,
        classificationByPathKey,
        gameMeta,
        cursorMoverElo,
        criticalMode,
        serverMentalModel: reviewCritical?.detail?.mental_model ?? null,
    })
    const [concealMentalModel, setConcealMentalModel] = useState(false)
    const mentalReviewPosition = useMemo(() => {
        if (!cursorPath?.length || !cursorNode?.uci) return null
        const parent = getNodeAtPath(treeRoot, cursorPath.slice(0, -1))
        const fen = parent?.fen
        const side = sideToMoveFromFen(fen)
        if (!fen || !side) return null
        return {
            pathKey: pathKeyFromPath(cursorPath),
            ply: cursorPath.length,
            fen,
            side,
            targetMove: cursorSan || cursorNode.uci,
            rulesVersion: MENTAL_MODEL_RULES_VERSION,
            appVersion: BETA_LABEL,
        }
    }, [cursorNode, cursorPath, cursorSan, treeRoot])

    const mentalDecisionContext = useMemo(() => {
        const parentPath = cursorPath?.length ? cursorPath.slice(0, -1) : []
        const parent = getNodeAtPath(treeRoot, parentPath)
        const jobFen = criticalMode ? reviewCritical?.detail?.fen_before : null
        return describeMentalDecisionContext({
            boardFen,
            cursorFen: cursorNode?.fen ?? null,
            decisionFen: jobFen || parent?.fen,
            targetMoveUci: jobFen ? pack?.played_move?.uci : cursorNode?.uci,
            targetMoveSan: jobFen ? pack?.played_move?.san : cursorSan,
            source: mental1600View.source === 'server' ? 'job' : 'client',
        })
    }, [
        boardFen,
        criticalMode,
        cursorNode,
        cursorPath,
        cursorSan,
        mental1600View.source,
        pack,
        reviewCritical,
        treeRoot,
    ])

    const tabLabels = showMentalTab
        ? ['Motor', 'Referencias', 'Análisis avanzado', 'Mental 1600']
        : ['Motor', 'Referencias', 'Análisis avanzado']

    const pgnMoveListProps = {
        treeRoot,
        cursorPath,
        onSelectPath: goToPath,
        onDeleteVariation: requestDeleteVariation,
        onTruncateForward: requestTruncateForward,
        onDeleteVariationMove: requestDeleteVariationMove,
        onPromoteToMainLine: requestPromoteToMainLine,
        onDemoteMainLine: requestDemoteMainLine,
        pathHasContinuations,
        evalByFen,
        classificationByPathKey,
        classificationProgress,
        playerColor,
        resultLabel: pgnResultLabel,
        mainLineResult: gameMeta?.result ?? null,
        rootPositionLabel,
        sourcePgn: effectiveSourcePgn,
        plyUserByPathKey,
        onSaveStudy: gameId ? handleSaveStudy : null,
        onForkPositionToCatalog: gameId && treeRoot?.fen ? openForkPositionDialog : null,
        forkPositionBusy: forkBusy,
        studyDirty,
        saveStudyBusy,
        saveStudyMessage,
        onSourcePgnChange: handleSourcePgnChange,
    }

    const handleManualAnalysisUpdated = useCallback(
        (updated) => {
            if (!onGameMetaChange || !updated) return
            onGameMetaChange({
                ...(gameMeta || {}),
                ...updated,
                pgn: updated.pgn ?? gameMeta?.pgn,
                manual_analysis: Boolean(updated.manual_analysis),
            })
        },
        [gameMeta, onGameMetaChange],
    )

    const handleExternalReferencesUpdated = useCallback(
        (updated) => {
            if (!onGameMetaChange || !updated) return
            onGameMetaChange({
                ...(gameMeta || {}),
                ...updated,
                pgn: updated.pgn ?? gameMeta?.pgn,
                external_references: updated.external_references || '',
            })
        },
        [gameMeta, onGameMetaChange],
    )

    const renderManualAnalysisCheckbox = () => (
        <CoachManualAnalysisCheckbox
            gameId={gameId}
            checked={Boolean(gameMeta?.manual_analysis)}
            onUpdated={handleManualAnalysisUpdated}
        />
    )

    const renderMoveGlyph = (width) => (
        <CoachMoveGlyph
            square={uciDestinationSquare(lastMove)}
            nag={getPlyUserAnnotation(plyUserByPathKey, cursorPath)?.nag}
            orientation={orientation}
            boardWidth={width}
        />
    )

    const showEvalBar = evalBarVisible && !pgmPlayShell
    const currentEvalScore = boardFen ? scoreByFen?.[boardFen] ?? null : null

    const renderEvalBarBesideBoard = (width, boardNode) => {
        if (!showEvalBar) return boardNode
        const boardW = Math.max(200, width - EVAL_BAR_SLOT_PX)
        return (
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <Box sx={{ pt: '22px', pb: '22px', mr: 0.75 }}>
                    <CoachEvalBar
                        score={currentEvalScore}
                        orientation={orientation}
                        height={boardW}
                    />
                </Box>
                {typeof boardNode === 'function' ? boardNode(boardW) : boardNode}
            </Box>
        )
    }

    const renderBoardAtWidth = (width) => {
        const boardW = showEvalBar ? Math.max(200, width - EVAL_BAR_SLOT_PX) : width
        return renderEvalBarBesideBoard(
            width,
            <CoachCapturedPiecesStack
                orientation={orientation}
                capturedByWhite={capturedPieces.capturedByWhite}
                capturedByBlack={capturedPieces.capturedByBlack}
                boardWidth={boardW}
            >
                <Box sx={{ position: 'relative', width: boardW, maxWidth: '100%' }}>
                    {positionSetup ? (
                        <CoachFenPieceEditor
                            fen={setupFen}
                            editorKey={setupEditorKey}
                            orientation={orientation}
                            boardWidth={boardW}
                            onFenChange={onSetupFenChange}
                            showHint={false}
                        />
                    ) : (
                    <ChessinsightBoard
                        fen={boardFen}
                        orientation={orientation}
                        lastMove={lastMove}
                        viewOnly={boardViewOnly}
                        onMove={handleBoardMove}
                        boardWidth={boardW}
                        boardId="chessinsight-board-fullscreen"
                        enableSquareCircles={!criticalMode}
                        squareCircles={squareCircles}
                        onSquareCirclesChange={handleSquareCirclesChange}
                    />
                    )}
                    {renderMoveGlyph(boardW)}
                    {pendingPromotion && !criticalMode && (
                        <CoachPromotionPicker
                            pending={pendingPromotion}
                            boardWidth={boardW}
                            orientation={orientation}
                            moverColor={boardFen.split(/\s+/)[1] === 'b' ? 'black' : 'white'}
                            onSelect={handlePromotionSelect}
                            onCancel={cancelPendingPromotion}
                        />
                    )}
                </Box>
            </CoachCapturedPiecesStack>,
        )
    }

    return (
        <Box>
            {!embedded && title && (
                <Typography variant="h5" gutterBottom>
                    {title}
                </Typography>
            )}
            {!embedded && subtitle}
            {!embedded && (
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
                    {returnTo && (
                        <Button
                            component={RouterLink}
                            to={returnTo}
                            variant="outlined"
                            size="small"
                        >
                            {backLabel}
                        </Button>
                    )}
                    {!pgmPlayShell && (
                        <Button
                            variant="contained"
                            size="small"
                            disabled={creatingBlank || blankGameDisabled}
                            onClick={startBlankGame}
                        >
                            {creatingBlank ? 'Creando…' : 'Nueva partida'}
                        </Button>
                    )}
                </Box>
            )}
            {blankGameError && (
                <Alert severity="error" sx={{ mb: 2 }}>
                    {blankGameError}
                </Alert>
            )}

            {importBanner && (
                <Alert severity="success" sx={{ mb: 2 }}>
                    {importBanner}
                </Alert>
            )}
            {topAlerts}

            <Grid
                container
                spacing={2}
                alignItems="flex-start"
                sx={{ flexWrap: { xs: 'wrap', sm: 'nowrap' } }}
            >
                {studyRail ? (
                    <Grid size={{ xs: 12, sm: 'auto' }} sx={{ width: { sm: 260 }, minWidth: 0 }}>
                        {studyRail}
                    </Grid>
                ) : null}
                <Grid
                    size={{ xs: 12, sm: pgmPlayShell ? 12 : 7, md: pgmPlayShell ? 12 : 7 }}
                    order={{ xs: 1, sm: 1 }}
                    sx={{ minWidth: 0, flex: { sm: '1 1 0' } }}
                >
                    <Paper
                        ref={boardColumnRef}
                        sx={{
                            p: 2,
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'flex-start',
                        }}
                    >
                        <Box
                            ref={boardKeyboardRef}
                            tabIndex={criticalMode ? -1 : 0}
                            role="group"
                            aria-label="Tablero. Flechas izquierda y derecha para retroceder o avanzar en la línea."
                            onPointerDown={criticalMode ? undefined : focusBoardRegion}
                            sx={{
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                width: '100%',
                                outline: 'none',
                                borderRadius: 1,
                                '&:focus-visible': {
                                    boxShadow: (theme) => `0 0 0 2px ${theme.palette.primary.main}`,
                                },
                            }}
                        >
                        <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        {showEvalBar && (
                            <Box sx={{ pt: '22px', pb: '22px', mr: 0.75 }}>
                                <CoachEvalBar
                                    score={currentEvalScore}
                                    orientation={orientation}
                                    height={boardWidth}
                                />
                            </Box>
                        )}
                        <CoachCapturedPiecesStack
                            orientation={orientation}
                            capturedByWhite={capturedPieces.capturedByWhite}
                            capturedByBlack={capturedPieces.capturedByBlack}
                            boardWidth={boardWidth}
                        >
                            <Box
                                sx={{
                                    position: 'relative',
                                    width: boardWidth,
                                    maxWidth: '100%',
                                }}
                            >
                                {positionSetup ? (
                                    <CoachFenPieceEditor
                                        fen={setupFen}
                                        editorKey={setupEditorKey}
                                        orientation={orientation}
                                        boardWidth={boardWidth}
                                        onFenChange={onSetupFenChange}
                                        showHint={false}
                                    />
                                ) : (
                                <ChessinsightBoard
                                    fen={boardFen}
                                    orientation={orientation}
                                    lastMove={lastMove}
                                    viewOnly={boardViewOnly}
                                    onMove={handleBoardMove}
                                    boardWidth={boardWidth}
                                    enableSquareCircles={!criticalMode}
                                    squareCircles={squareCircles}
                                    onSquareCirclesChange={handleSquareCirclesChange}
                                />
                                )}
                                {renderMoveGlyph(boardWidth)}
                                {boardOverlay}
                                {pendingPromotion && !criticalMode && (
                                    <CoachPromotionPicker
                                        pending={pendingPromotion}
                                        boardWidth={boardWidth}
                                        orientation={orientation}
                                        moverColor={
                                            boardFen.split(/\s+/)[1] === 'b' ? 'black' : 'white'
                                        }
                                        onSelect={handlePromotionSelect}
                                        onCancel={cancelPendingPromotion}
                                    />
                                )}
                            </Box>
                        </CoachCapturedPiecesStack>
                        </Box>
                        <Box
                            sx={{
                                width: showEvalBar ? boardWidth + EVAL_BAR_SLOT_PX : boardWidth,
                                maxWidth: '100%',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: 0.5,
                                mt: 0.5,
                            }}
                        >
                            {!pgmPlayShell && renderManualAnalysisCheckbox()}
                            <Box sx={{ display: 'flex', alignItems: 'center', marginLeft: 'auto', flexShrink: 0, gap: 0.5 }}>
                            {deepAnalysis && !pgmPlayShell && (
                                <Tooltip
                                    title={
                                        deepAnalysis.povUsername
                                            ? `Ejecutar análisis profundo como ${deepAnalysis.povUsername}`
                                            : 'Ejecutar análisis profundo'
                                    }
                                >
                                    <span>
                                        <IconButton
                                            size="small"
                                            onClick={deepAnalysis.onRun}
                                            disabled={
                                                deepAnalysis.running || deepAnalysis.disabled
                                            }
                                            aria-label="Ejecutar análisis profundo"
                                        >
                                            {deepAnalysis.running ? (
                                                <CircularProgress size={18} />
                                            ) : (
                                                <QueryStats fontSize="small" />
                                            )}
                                        </IconButton>
                                    </span>
                                </Tooltip>
                            )}
                            {!pgmPlayShell && (
                                <Tooltip
                                    title={
                                        evalBarVisible
                                            ? 'Ocultar barra de evaluación'
                                            : 'Mostrar barra de evaluación'
                                    }
                                >
                                    <IconButton
                                        size="small"
                                        onClick={() => setEvalBarVisible((v) => !v)}
                                        aria-label={
                                            evalBarVisible
                                                ? 'Ocultar barra de evaluación'
                                                : 'Mostrar barra de evaluación'
                                        }
                                        aria-pressed={evalBarVisible}
                                        color={evalBarVisible ? 'primary' : 'default'}
                                    >
                                        <BarChart fontSize="small" />
                                    </IconButton>
                                </Tooltip>
                            )}
                            {!criticalMode && !pgmPlayShell && (
                                <Tooltip title="Pantalla completa (tablero y PGN)">
                                    <IconButton
                                        size="small"
                                        onClick={() => setBoardFullscreen(true)}
                                        aria-label="Pantalla completa del tablero"
                                    >
                                        <Fullscreen fontSize="small" />
                                    </IconButton>
                                </Tooltip>
                            )}
                            {!orientationLocked && (
                                <IconButton
                                    size="small"
                                    onClick={flipBoard}
                                    aria-label="Girar tablero"
                                    title="Girar tablero"
                                >
                                    <FlipCameraAndroid fontSize="small" />
                                </IconButton>
                            )}
                            </Box>
                        </Box>
                        {deepAnalysis && !pgmPlayShell && deepAnalysis.povChoices?.length > 0 && (
                            <FormControl
                                size="small"
                                sx={{ mt: 0.75, width: boardWidth, maxWidth: '100%' }}
                            >
                                <InputLabel id="coach-analysis-pov-label">POV</InputLabel>
                                <Select
                                    labelId="coach-analysis-pov-label"
                                    label="POV"
                                    value={deepAnalysis.povUsername || ''}
                                    disabled={deepAnalysis.running}
                                    onChange={(event) =>
                                        deepAnalysis.onPovChange?.(event.target.value)
                                    }
                                >
                                    {deepAnalysis.povChoices.map((choice) => (
                                        <MenuItem key={choice.color} value={choice.username}>
                                            {choice.label}
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        )}
                        <CoachCurrentFenBar
                            fen={boardFen}
                            maxWidth={boardWidth}
                            returnTo={returnTo}
                        />
                        {!criticalMode && !pgmPlayShell && (
                            <Typography
                                variant="caption"
                                color="text.secondary"
                                sx={{ mt: 1, textAlign: 'center' }}
                            >
                                {gameId
                                    ? 'Arrastrá piezas para probar variantes; se guardan solas en ~1 s (o «Guardar estudio» en el panel PGN).'
                                    : 'Arrastrá piezas para probar variantes (solo esta sesión). Al coronar, elegí pieza en el tablero.'}
                            </Typography>
                        )}
                        {!criticalMode && !pgmPlayShell && (
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 2 }}>
                                <IconButton size="small" onClick={stepFirst} aria-label="Primera posición">
                                    <FirstPage />
                                </IconButton>
                                <IconButton
                                    size="small"
                                    onClick={stepBack}
                                    disabled={cursorPath.length <= 0}
                                    aria-label="Jugada anterior"
                                >
                                    <NavigateBefore />
                                </IconButton>
                                <Typography
                                    variant="body2"
                                    component="span"
                                    sx={{
                                        mx: 1,
                                        minWidth: 100,
                                        textAlign: 'center',
                                        userSelect: 'none',
                                    }}
                                >
                                    {moveLabel}
                                </Typography>
                                <IconButton
                                    size="small"
                                    onClick={stepForward}
                                    disabled={!canStepForward}
                                    aria-label="Jugada siguiente"
                                >
                                    <NavigateNext />
                                </IconButton>
                                <IconButton
                                    size="small"
                                    onClick={stepLast}
                                    aria-label="Última posición de la rama"
                                >
                                    <LastPage />
                                </IconButton>
                            </Box>
                        )}
                        {!criticalMode && !boardFullscreen && !pgmPlayShell && (
                            <CoachPlyAnnotationPanel
                                width={boardWidth}
                                cursorPath={cursorPath}
                                cursorSan={cursorSan}
                                pgnComment={cursorPath?.length ? cursorNode?.pgnComment || '' : ''}
                                plyUserByPathKey={plyUserByPathKey}
                                onPlyUserAnnotationChange={handlePlyUserAnnotationChange}
                                onPgnCommentChange={handlePgnCommentChange}
                            />
                        )}
                        </Box>
                        {criticalMode && (
                            <Button size="small" sx={{ mt: 2 }} onClick={exitCritical}>
                                Volver al recorrido PGN
                            </Button>
                        )}
                    </Paper>
                </Grid>

                {!pgmPlayShell && (
                <Grid
                    size={{ xs: 12, sm: 5, md: 5 }}
                    order={{ xs: 2, sm: 2 }}
                    sx={{
                        minWidth: 0,
                        flex: { sm: '0 0 auto' },
                        width: { sm: '41.666667%' },
                        maxWidth: '100%',
                    }}
                >
                    <Tabs
                        value={tab}
                        onChange={(_, v) => setTab(v)}
                        variant="scrollable"
                        scrollButtons="auto"
                        allowScrollButtonsMobile
                        sx={{
                            mb: 1,
                            position: 'sticky',
                            top: 0,
                            zIndex: 2,
                            bgcolor: 'background.paper',
                            borderBottom: 1,
                            borderColor: 'divider',
                        }}
                    >
                        {tabLabels.map((label) => (
                            <Tab key={label} label={label} />
                        ))}
                    </Tabs>

                    <Box sx={{ mb: 2, minHeight: 120 }}>
                        {tab === tabLabels.indexOf('Referencias') && (
                            <CoachExternalReferences
                                gameId={gameId}
                                value={gameMeta?.external_references || ''}
                                onUpdated={handleExternalReferencesUpdated}
                            />
                        )}
                        {tab === 0 && (
                            <>
                                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                                    <Tooltip
                                        title={
                                            lightClassificationOn
                                                ? 'Desactivar análisis liviano (Stockfish WASM)'
                                                : 'Activar análisis liviano (Stockfish WASM)'
                                        }
                                    >
                                        <IconButton
                                            onClick={() => setLightClassificationOn((on) => !on)}
                                            color={lightClassificationOn ? 'primary' : 'default'}
                                            aria-pressed={lightClassificationOn}
                                            aria-label={
                                                lightClassificationOn
                                                    ? 'Desactivar análisis liviano'
                                                    : 'Activar análisis liviano'
                                            }
                                            size="small"
                                        >
                                            <PowerSettingsNew />
                                        </IconButton>
                                    </Tooltip>
                                </Box>
                                {showEvalChart && (
                                    <CoachEvalChartCollapsible
                                        series={evalCpSeries}
                                        cursorPly={evalChartCursorPly}
                                        onSelectPath={goToPath}
                                    />
                                )}
                                {lightClassificationOn && (
                                    <LiveEnginePanel
                                        liveState={liveEngine}
                                        targetDepth={liveDepth}
                                        multipv={liveMultipv}
                                    />
                                )}
                                {pack && criticalMode && (
                                    <>
                                        <Typography variant="subtitle2" sx={{ mb: 1 }}>
                                            Análisis Coach (job)
                                        </Typography>
                                        <EngineMultipvPanel
                                            pack={pack}
                                            depth={reviewCritical.stockfishDepth}
                                            multipv={reviewCritical.stockfishMultipv}
                                        />
                                    </>
                                )}
                                {pack && !criticalMode && (
                                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                                        Elegí una jugada crítica para ver el review pack del job.
                                    </Typography>
                                )}
                            </>
                        )}
                        {tab === tabLabels.indexOf('Análisis avanzado') && (
                            <AdvancedMoveAnalysisPanel
                                cursorPath={cursorPath}
                                cursorSan={cursorSan}
                                classificationByPathKey={classificationByPathKey}
                                classificationProgress={classificationProgress}
                                moverElo={cursorMoverElo}
                                targetDepth={classificationDepth}
                                multipv={classificationMultipv}
                                coachPlayerColor={playerColor}
                            />
                        )}
                        {showMentalTab && tab === tabLabels.indexOf('Mental 1600') && (
                            <Paper variant="outlined" sx={{ p: 2 }}>
                                <Mental1600Panel
                                    assessment={mental1600View.assessment}
                                    emptyMessage={mental1600View.emptyMessage}
                                    source={mental1600View.source}
                                    context={mentalDecisionContext}
                                    concealAssessment={concealMentalModel}
                                />
                                <MentalHumanReviewForm
                                    gameId={gameId}
                                    position={mentalReviewPosition}
                                    concealModel={concealMentalModel}
                                    onConcealModel={setConcealMentalModel}
                                />
                            </Paper>
                        )}
                    </Box>

                    {pendingPgnAction && (
                        <Box sx={{ mb: 1 }}>
                            <CoachConfirmBadge
                                message={pendingPgnAction.message}
                                confirmLabel={pendingPgnAction.confirmLabel}
                                onConfirm={confirmPendingPgnAction}
                                onCancel={cancelPendingPgnAction}
                            />
                        </Box>
                    )}

                    <CoachPgnMoveList {...pgnMoveListProps} maxHeight={320} />
                    <CoachChessStatisticsPanel gameId={gameId} />

                    {decisionsPanel}
                </Grid>
                )}
            </Grid>

            <Dialog
                open={forkDialogOpen}
                onClose={() => {
                    if (!forkBusy) setForkDialogOpen(false)
                }}
                fullWidth
                maxWidth="xs"
            >
                <DialogTitle>Nueva partida desde esta posición</DialogTitle>
                <DialogContent>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        Se guardará la posición del cursor y las variantes que continúan desde aquí como una
                        partida de estudio en el catálogo.
                    </Typography>
                    <TextField
                        label="Estudio"
                        fullWidth
                        value={forkStudyName}
                        onChange={(e) => setForkStudyName(e.target.value)}
                        disabled={forkBusy}
                        autoFocus
                    />
                    {forkError && (
                        <Typography variant="caption" color="error" display="block" sx={{ mt: 1 }}>
                            {forkError}
                        </Typography>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setForkDialogOpen(false)} disabled={forkBusy}>
                        Cancelar
                    </Button>
                    <Button variant="contained" onClick={confirmForkPositionToCatalog} disabled={forkBusy}>
                        {forkBusy ? 'Guardando…' : 'Guardar en Partidas'}
                    </Button>
                </DialogActions>
            </Dialog>

            <CoachBoardFullscreenOverlay
                open={boardFullscreen && !criticalMode}
                onClose={() => setBoardFullscreen(false)}
                pgnVisible={fullscreenPgnVisible}
                onTogglePgn={() => setFullscreenPgnVisible((v) => !v)}
                onFlipBoard={orientationLocked ? undefined : flipBoard}
                moveLabel={moveLabel}
                stepFirst={stepFirst}
                stepBack={stepBack}
                stepForward={stepForward}
                stepLast={stepLast}
                canStepForward={canStepForward}
                cursorPathLength={cursorPath.length}
                board={renderBoardAtWidth}
                pgnPanel={
                    <>
                        {pendingPgnAction && (
                            <Box sx={{ mb: 1 }}>
                                <CoachConfirmBadge
                                    message={pendingPgnAction.message}
                                    confirmLabel={pendingPgnAction.confirmLabel}
                                    onConfirm={confirmPendingPgnAction}
                                    onCancel={cancelPendingPgnAction}
                                />
                            </Box>
                        )}
                        <CoachPgnMoveList
                            {...pgnMoveListProps}
                            onHidePgnPanel={() => setFullscreenPgnVisible(false)}
                        />
                        <CoachChessStatisticsPanel gameId={gameId} />
                    </>
                }
                gameTitle={gameMeta ? formatCoachGameDescription(gameMeta) : ''}
                headerExtra={
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        {renderManualAnalysisCheckbox()}
                        <Button size="small" onClick={() => setEvalBarVisible((v) => !v)}>
                            {evalBarVisible ? 'Ocultar barra' : 'Mostrar barra'}
                        </Button>
                    </Box>
                }
                chapterBar={fullscreenChapterBar}
                chapterList={fullscreenChapterList}
                annotationPanel={
                    <CoachPlyAnnotationPanel
                        collapsible
                        width="100%"
                        cursorPath={cursorPath}
                        cursorSan={cursorSan}
                        pgnComment={cursorPath?.length ? cursorNode?.pgnComment || '' : ''}
                        plyUserByPathKey={plyUserByPathKey}
                        onPlyUserAnnotationChange={handlePlyUserAnnotationChange}
                        onPgnCommentChange={handlePgnCommentChange}
                    />
                }
            />
            <CoachNewGameDialog
                open={newGameOpen}
                onClose={() => setNewGameOpen(false)}
                defaultStudyName={studyName}
                defaultChapterCount={studyChapterCount}
                onCreated={(game) =>
                    navigate(`/coach/games/${game.id}/analysis`, {
                        state: returnTo ? { returnTo } : undefined,
                    })
                }
            />
        </Box>
    )
}
