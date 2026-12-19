import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
    Box,
    Button,
    IconButton,
    Menu,
    MenuItem,
    Paper,
    Tooltip,
    Typography,
} from '@mui/material'
import ContentCopy from '@mui/icons-material/ContentCopy'
import DeleteOutline from '@mui/icons-material/DeleteOutline'
import TableChartOutlined from '@mui/icons-material/TableChartOutlined'
import CoachPgnHeadersDialog from './CoachPgnHeadersDialog.jsx'
import {
    buildPgnClipboardText,
    copyTextToClipboard,
    formatMainLinePgnMovetext,
    formatTreePgnMovetext,
} from '../../utils/coachPgnExport.js'
import { formatClassificationProgressLabel } from '../../utils/coachEngineLabels.js'
import {
    buildLabelTooltip,
    buildPgnDisplayRows,
    isErrorEngineLabel,
    isPathSelected,
    labelChipAbbrev,
    labelChipColors,
    lookupClassification,
    PGN_CLASSIFICATION_LEGEND,
    pgnMoveTextSx,
    advanceMoveNumForVariationStep,
    pairVariationSteps,
    tokenizeVariationChain,
} from '../../utils/coachPgnDisplay.js'
import { nagPgnColor } from '../../utils/coachMoveGlyph.js'
import {
    getNodeAtPath,
    isMainLinePath,
    isVariationPath,
    variationBranchHeadPath,
} from '../../utils/coachVariationTree.js'
import { getPlyUserAnnotation } from '../../utils/coachPlyUserAnnotations.js'

/** Scroll only the PGN list panel — avoid moving the document (keeps the board in view). */
function scrollElementWithinScrollParent(scrollParent, element) {
    if (!scrollParent || !element) return
    const parentRect = scrollParent.getBoundingClientRect()
    const elRect = element.getBoundingClientRect()
    if (elRect.top < parentRect.top) {
        scrollParent.scrollTop -= parentRect.top - elRect.top
    } else if (elRect.bottom > parentRect.bottom) {
        scrollParent.scrollTop += elRect.bottom - parentRect.bottom
    }
}

function PgnLegend() {
    return (
        <Typography variant="caption" color="text.secondary" component="div" sx={{ mt: 0.5, lineHeight: 1.8 }}>
            {PGN_CLASSIFICATION_LEGEND.map((item, i) => {
                const colors = labelChipColors(item.label)
                return (
                    <Box
                        component="span"
                        key={item.label}
                        sx={{ mr: i < PGN_CLASSIFICATION_LEGEND.length - 1 ? 1.25 : 0 }}
                    >
                        <Box
                            component="span"
                            sx={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                minWidth: 22,
                                px: 0.35,
                                py: 0.05,
                                borderRadius: 0.5,
                                border: 1,
                                fontSize: '0.65rem',
                                fontWeight: 700,
                                fontFamily: 'inherit',
                                verticalAlign: 'middle',
                                mr: 0.35,
                                ...colors,
                            }}
                        >
                            {item.symbol}
                        </Box>
                        {item.text}
                    </Box>
                )
            })}
        </Typography>
    )
}

function EvalChip({ fen, evalByFen }) {
    const text = fen ? evalByFen?.[fen] : null
    return (
        <Typography
            component="span"
            variant="caption"
            sx={{
                color: 'text.secondary',
                userSelect: 'none',
                fontVariantNumeric: 'tabular-nums',
                minWidth: 44,
                textAlign: 'right',
                display: 'inline-block',
            }}
        >
            {text ?? '·'}
        </Typography>
    )
}

function LabelBadge({ classification }) {
    if (!classification?.engineLabel || !isErrorEngineLabel(classification.engineLabel)) return null
    const label = classification.engineLabel
    const colors = labelChipColors(label)
    const abbrev = labelChipAbbrev(label)
    if (!abbrev) return null
    const tip = buildLabelTooltip(classification)
    return (
        <Tooltip
            title={
                <Typography component="div" sx={(theme) => ({ whiteSpace: 'pre-line', ...pgnMoveTextSx(theme) })}>
                    {tip}
                </Typography>
            }
            slotProps={{
                tooltip: {
                    sx: (theme) => ({
                        ...pgnMoveTextSx(theme),
                        maxWidth: 420,
                    }),
                },
            }}
            enterDelay={400}
        >
            <Box
                component="span"
                sx={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    minWidth: 22,
                    px: 0.4,
                    py: 0.05,
                    borderRadius: 0.5,
                    border: 1,
                    fontSize: '0.65rem',
                    fontWeight: 700,
                    lineHeight: 1.2,
                    userSelect: 'none',
                    ...colors,
                }}
            >
                {abbrev}
            </Box>
        </Tooltip>
    )
}

function MoveMetrics({ fen, evalByFen }) {
    return (
        <Box
            component="span"
            sx={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                minWidth: 48,
                mx: 0.35,
                verticalAlign: 'baseline',
            }}
        >
            <EvalChip fen={fen} evalByFen={evalByFen} />
        </Box>
    )
}

function InlineMove({
    half,
    selected,
    onSelectPath,
    moveRef,
    italic,
    onMoveContextMenu,
    contextMeta,
    commentTip = null,
}) {
    if (!half?.san) return null
    const button = (
        <Box
            ref={selected ? moveRef : undefined}
            component="button"
            type="button"
            onClick={() => onSelectPath(half.path)}
            onContextMenu={
                onMoveContextMenu
                    ? (e) => onMoveContextMenu(e, half, contextMeta)
                    : undefined
            }
            aria-current={selected ? 'true' : undefined}
            aria-label={half.san}
            sx={(theme) => ({
                ...pgnMoveTextSx(theme),
                border: 'none',
                background: 'none',
                cursor: 'pointer',
                px: 0.25,
                py: 0.1,
                borderRadius: 0.5,
                fontStyle: italic ? 'italic' : 'normal',
                color: italic ? 'secondary.main' : 'text.primary',
                bgcolor: selected ? 'primary.main' : 'transparent',
                ...(selected ? { color: 'primary.contrastText' } : {}),
                '&:hover': {
                    bgcolor: selected ? 'primary.dark' : 'action.hover',
                },
            })}
        >
            {half.san}
        </Box>
    )
    if (!commentTip) return button
    return (
        <Tooltip title={commentTip} enterDelay={400}>
            {button}
        </Tooltip>
    )
}

function PgnCommentNote({ text, block = false }) {
    const note = String(text || '').trim()
    if (!note) return null
    const short = note.length > 160 ? `${note.slice(0, 160)}…` : note
    return (
        <Tooltip title={note}>
            <Typography
                component={block ? 'div' : 'span'}
                variant="caption"
                color="text.secondary"
                sx={{
                    mx: block ? 0 : 0.35,
                    mt: block ? 0.15 : 0,
                    pl: block ? 2 : 0,
                    display: block ? 'block' : 'inline',
                    fontStyle: 'italic',
                    userSelect: 'text',
                    whiteSpace: 'pre-wrap',
                }}
            >
                {short}
            </Typography>
        </Tooltip>
    )
}

function commentTextForHalf(half, plyUserByPathKey) {
    if (!half) return ''
    const userAnn = getPlyUserAnnotation(plyUserByPathKey, half.path)
    return String(userAnn?.comment || half.pgnComment || '').trim()
}

function UserNagSuffix({ nag }) {
    if (!nag) return null
    return (
        <Typography
            component="span"
            variant="body2"
            sx={{ mx: 0.1, fontWeight: 700, userSelect: 'none', color: nagPgnColor(nag) }}
        >
            {nag}
        </Typography>
    )
}

function VariationMoveToken({
    tok,
    cursorPath,
    onSelectPath,
    onDeleteVariation,
    onMoveContextMenu,
    evalByFen,
    activeRef,
    isBranchHead,
    plyUserByPathKey,
    stacked = false,
    parenBefore = false,
    parenAfter = false,
    hidePrefix = false,
}) {
    const selected = isPathSelected(cursorPath, tok.half.path)
    const userAnn = getPlyUserAnnotation(plyUserByPathKey, tok.half.path)
    const comment = userAnn?.comment || tok.half.pgnComment
    const paren = (glyph) => (
        <Typography component="span" variant="body2" color="text.secondary" sx={{ mx: 0.15, userSelect: 'none' }}>
            {glyph}
        </Typography>
    )
    const line = (
        <>
            {parenBefore ? paren('(') : null}
            {!hidePrefix && (
                <Typography
                    component="span"
                    variant="body2"
                    color="text.secondary"
                    sx={{ mr: 0.15, userSelect: 'none' }}
                >
                    {tok.prefix}
                </Typography>
            )}
            <InlineMove
                half={tok.half}
                selected={selected}
                onSelectPath={onSelectPath}
                moveRef={selected ? activeRef : undefined}
                italic={!tok.half.fromGame}
                onMoveContextMenu={onMoveContextMenu}
                contextMeta={{ isBranchHead }}
                commentTip={userAnn?.comment || tok.half.pgnComment || null}
            />
            <UserNagSuffix nag={userAnn?.nag} />
            {!stacked && <PgnCommentNote text={comment} />}
            <EvalChip fen={tok.half.fen} evalByFen={evalByFen} />
            {!tok.half.fromGame && isBranchHead && onDeleteVariation && (
                <Tooltip title="Quitar variante">
                    <IconButton
                        size="small"
                        aria-label="Quitar variante"
                        onClick={(e) => {
                            e.stopPropagation()
                            onDeleteVariation(tok.half.path)
                        }}
                        sx={{ p: 0.15, verticalAlign: 'middle', ml: 0.1 }}
                    >
                        <DeleteOutline sx={{ fontSize: 13 }} />
                    </IconButton>
                </Tooltip>
            )}
            {parenAfter ? paren(')') : null}
        </>
    )
    if (!stacked) return line
    return (
        <Box sx={{ display: 'block', width: '100%' }}>
            <Box sx={{ display: 'inline-flex', alignItems: 'baseline', flexWrap: 'wrap' }}>{line}</Box>
            <PgnCommentNote text={comment} block />
        </Box>
    )
}

function VariationBranch({
    branch,
    startMoveNum,
    nestLevel,
    cursorPath,
    onSelectPath,
    onDeleteVariation,
    onMoveContextMenu,
    evalByFen,
    activeRef,
    layout = 'inline',
    plyUserByPathKey,
}) {
    const steps = branch.steps || (branch.chain || []).map((half) => ({ half, nested: [] }))
    const inline = layout === 'inline'
    let moveNum = startMoveNum
    const annotated = steps.map((step, stepIdx) => {
        const nextHalf = steps[stepIdx + 1]?.half
        const tokens = tokenizeVariationChain(
            nextHalf ? [step.half, nextHalf] : [step.half],
            moveNum,
        )
        const nestedStart = Math.floor((step.half.ply - 1) / 2) + 1
        moveNum = advanceMoveNumForVariationStep(step.half, moveNum, nextHalf)
        return {
            half: step.half,
            nested: step.nested || [],
            tok: tokens[0],
            stepIdx,
            nestedStart,
        }
    })
    const rows = inline ? annotated.map((step) => ({ steps: [step] })) : pairVariationSteps(annotated)
    return (
        <Box
            component={inline ? 'span' : 'div'}
            sx={{
                display: inline ? 'inline-flex' : 'block',
                flexWrap: 'wrap',
                alignItems: 'baseline',
                gap: '2px 4px',
                maxWidth: inline ? '100%' : '100%',
                width: inline ? 'auto' : '100%',
                minWidth: 0,
                pl: inline ? 0 : 0.75 + nestLevel * 0.5,
                mt: inline ? 0 : 0.25,
                mb: inline ? 0 : 0.15,
                whiteSpace: 'normal',
                wordBreak: 'break-word',
                overflowWrap: 'anywhere',
                boxSizing: 'border-box',
                verticalAlign: inline ? 'baseline' : undefined,
            }}
        >
            <Box
                component={inline ? 'span' : 'div'}
                sx={{
                    display: inline ? 'inline-flex' : 'flex',
                    flexDirection: inline ? 'row' : 'column',
                    flexWrap: 'wrap',
                    alignItems: inline ? 'baseline' : 'flex-start',
                    gap: '2px 4px',
                    maxWidth: '100%',
                    minWidth: 0,
                    width: inline ? 'auto' : '100%',
                }}
            >
                {inline && (
                    <Typography component="span" variant="body2" color="text.secondary" sx={{ mx: 0.15 }}>
                        (
                    </Typography>
                )}
                {rows.map((row, rowIdx) => {
                    const isFirstRow = rowIdx === 0
                    const isLastRow = rowIdx === rows.length - 1
                    const rowNested = row.steps.flatMap((step) =>
                        (step.nested || []).map((sub) => ({ sub, nestedStart: step.nestedStart })),
                    )
                    return (
                        <Box
                            key={row.steps.map((step) => step.half.path.join('-')).join('|')}
                            component={inline ? 'span' : 'div'}
                            sx={{ display: inline ? 'inline' : 'block', width: inline ? 'auto' : '100%', pl: inline ? 0 : 1 }}
                        >
                            <Box
                                component={inline ? 'span' : 'div'}
                                sx={{
                                    display: inline ? 'inline' : 'flex',
                                    flexDirection: 'row',
                                    alignItems: 'baseline',
                                    flexWrap: 'wrap',
                                    gap: '2px 4px',
                                    width: inline ? 'auto' : '100%',
                                }}
                            >
                                {row.steps.map((step, indexInRow) => (
                                    <VariationMoveToken
                                        key={step.half.path.join('-')}
                                        tok={step.tok}
                                        cursorPath={cursorPath}
                                        onSelectPath={onSelectPath}
                                        onDeleteVariation={onDeleteVariation}
                                        onMoveContextMenu={onMoveContextMenu}
                                        evalByFen={evalByFen}
                                        activeRef={activeRef}
                                        isBranchHead={step.stepIdx === 0}
                                        plyUserByPathKey={plyUserByPathKey}
                                        stacked={false}
                                        hidePrefix={!inline && step.half.color === 'b' && indexInRow > 0}
                                        parenBefore={!inline && isFirstRow && indexInRow === 0}
                                        parenAfter={
                                            !inline
                                            && isLastRow
                                            && indexInRow === row.steps.length - 1
                                            && rowNested.length === 0
                                        }
                                    />
                                ))}
                            </Box>
                            {rowNested.map(({ sub, nestedStart }) => (
                                <VariationBranch
                                    key={sub.headPath.join('-')}
                                    branch={sub}
                                    startMoveNum={nestedStart}
                                    nestLevel={nestLevel + 1}
                                    cursorPath={cursorPath}
                                    onSelectPath={onSelectPath}
                                    onDeleteVariation={onDeleteVariation}
                                    onMoveContextMenu={onMoveContextMenu}
                                    evalByFen={evalByFen}
                                    activeRef={activeRef}
                                    layout={layout}
                                    plyUserByPathKey={plyUserByPathKey}
                                />
                            ))}
                            {!inline && isLastRow && rowNested.length > 0 && (
                                <Typography component="div" variant="body2" color="text.secondary" sx={{ mx: 0.15 }}>
                                    )
                                </Typography>
                            )}
                        </Box>
                    )
                })}
                {inline && (
                    <Typography component="span" variant="body2" color="text.secondary" sx={{ mx: 0.15 }}>
                        )
                    </Typography>
                )}
            </Box>
        </Box>
    )
}

function InlineVariations({
    branches,
    startMoveNum,
    cursorPath,
    onSelectPath,
    onDeleteVariation,
    onMoveContextMenu,
    evalByFen,
    activeRef,
    layout = 'inline',
    plyUserByPathKey,
}) {
    if (!branches?.length) return null
    return (
        <>
            {branches.map((branch) => (
                <VariationBranch
                    key={branch.headPath.join('-')}
                    branch={branch}
                    startMoveNum={startMoveNum}
                    nestLevel={0}
                    cursorPath={cursorPath}
                    onSelectPath={onSelectPath}
                    onDeleteVariation={onDeleteVariation}
                    onMoveContextMenu={onMoveContextMenu}
                    evalByFen={evalByFen}
                    activeRef={activeRef}
                    layout={layout}
                    plyUserByPathKey={plyUserByPathKey}
                />
            ))}
        </>
    )
}

function playerMoveHighlightSx(classification, isPlayerMove) {
    if (!isPlayerMove || !classification?.engineLabel) return {}
    if (classification.engineLabel === 'blunder') {
        return { boxShadow: (t) => `inset 3px 0 0 ${t.palette.error.main}` }
    }
    if (classification.engineLabel === 'mistake') {
        return { boxShadow: (t) => `inset 3px 0 0 ${t.palette.warning.main}` }
    }
    return {}
}

function MoveHalfBlock({
    half,
    selected,
    onSelectPath,
    moveRef,
    evalByFen,
    classificationByPathKey,
    onMoveContextMenu,
    plyUserByPathKey,
    suppressComment = false,
}) {
    if (!half) return null
    const classification = lookupClassification(classificationByPathKey, half.path)
    const showError = classification && isErrorEngineLabel(classification.engineLabel)
    const userAnn = getPlyUserAnnotation(plyUserByPathKey, half.path)
    return (
        <Box
            component="span"
            sx={{ display: 'inline-flex', alignItems: 'baseline', flexWrap: 'wrap', whiteSpace: 'normal' }}
        >
            <InlineMove
                half={half}
                selected={selected}
                onSelectPath={onSelectPath}
                moveRef={moveRef}
                onMoveContextMenu={onMoveContextMenu}
                contextMeta={{ isBranchHead: false }}
                commentTip={userAnn?.comment || half.pgnComment || null}
            />
            <UserNagSuffix nag={userAnn?.nag} />
            {!suppressComment && <PgnCommentNote text={userAnn?.comment || half.pgnComment} />}
            {showError ? (
                <Box component="span" sx={{ mx: 0.2, verticalAlign: 'middle', lineHeight: 0 }}>
                    <LabelBadge classification={classification} />
                </Box>
            ) : null}
            <MoveMetrics fen={half.fen} evalByFen={evalByFen} />
        </Box>
    )
}

export default function CoachPgnMoveList({
    treeRoot,
    cursorPath = [],
    onSelectPath,
    onDeleteVariation,
    evalByFen = {},
    classificationByPathKey = null,
    playerColor = 'white',
    classificationProgress = null,
    resultLabel = null,
    mainLineResult = null,
    maxHeight = 520,
    onTruncateForward = null,
    onDeleteVariationMove = null,
    pathHasContinuations = null,
    rootPositionLabel = 'Posición inicial',
    sourcePgn = null,
    plyUserByPathKey = null,
    onSaveStudy = null,
    onHidePgnPanel = null,
    onForkPositionToCatalog = null,
    forkPositionBusy = false,
    studyDirty = false,
    saveStudyBusy = false,
    saveStudyMessage = null,
    movetextVisible = true,
    onToggleMovetext = null,
    onSourcePgnChange = null,
    onPromoteToMainLine = null,
    onDemoteMainLine = null,
}) {
    const rows = useMemo(() => buildPgnDisplayRows(treeRoot), [treeRoot])
    const activeRef = useRef(null)
    const scrollContainerRef = useRef(null)
    const [moveMenu, setMoveMenu] = useState(null)
    const [headersOpen, setHeadersOpen] = useState(false)

    useEffect(() => {
        scrollElementWithinScrollParent(scrollContainerRef.current, activeRef.current)
    }, [cursorPath])

    const openPgnContextMenu = useCallback((event, half = null, contextMeta = {}) => {
        event.preventDefault()
        event.stopPropagation()
        const isBranchHead = Boolean(contextMeta.isBranchHead)
        const path = half?.path
        const inVariation = isVariationPath(path)
        const node = path?.length ? getNodeAtPath(treeRoot, path) : null
        const headPath = inVariation ? variationBranchHeadPath(path) : []
        const headNode = headPath.length ? getNodeAtPath(treeRoot, headPath) : null
        const canTruncate =
            path?.length && pathHasContinuations?.(path) && onTruncateForward
        const canDeleteLeaf =
            path?.length &&
            node &&
            !node.children?.length &&
            onDeleteVariationMove
        const parent = path?.length ? getNodeAtPath(treeRoot, path.slice(0, -1)) : null
        const canPromote =
            inVariation && path?.length && onPromoteToMainLine
        const canDemote =
            path?.length &&
            isMainLinePath(path) &&
            (parent?.children?.length || 0) > 1 &&
            onDemoteMainLine
        const canDeleteBranch =
            inVariation &&
            half &&
            headNode &&
            !headNode.fromGame &&
            onDeleteVariation
        setMoveMenu({
            mouseX: event.clientX,
            mouseY: event.clientY,
            half,
            isBranchHead,
            inVariation,
            variationHeadPath: headPath,
            canTruncate,
            canDeleteLeaf,
            canDeleteBranch,
            canPromote,
            canDemote,
        })
    }, [
        treeRoot,
        onTruncateForward,
        onDeleteVariation,
        onDeleteVariationMove,
        onPromoteToMainLine,
        onDemoteMainLine,
        pathHasContinuations,
    ])

    const handleMoveContextMenu = useCallback(
        (event, half, contextMeta = {}) => {
            openPgnContextMenu(event, half, contextMeta)
        },
        [openPgnContextMenu],
    )

    const handlePanelContextMenu = useCallback(
        (event) => {
            openPgnContextMenu(event, null, {})
        },
        [openPgnContextMenu],
    )

    const closeMoveMenu = () => setMoveMenu(null)

    const handleCopyMainLine = useCallback(async () => {
        const movetext = formatMainLinePgnMovetext(treeRoot, {
            result: mainLineResult,
            plyUserByPathKey,
        })
        const text = buildPgnClipboardText(movetext, sourcePgn)
        if (!text) {
            closeMoveMenu()
            return
        }
        try {
            await copyTextToClipboard(text)
        } catch {
            /* clipboard denied — silent */
        }
        closeMoveMenu()
    }, [treeRoot, mainLineResult, sourcePgn, plyUserByPathKey])

    const handleCopyWithVariations = useCallback(async () => {
        const movetext = formatTreePgnMovetext(treeRoot, {
            result: mainLineResult,
            plyUserByPathKey,
        })
        const text = buildPgnClipboardText(movetext, sourcePgn)
        if (!text) {
            closeMoveMenu()
            return
        }
        try {
            await copyTextToClipboard(text)
        } catch {
            /* clipboard denied */
        }
        closeMoveMenu()
    }, [treeRoot, mainLineResult, sourcePgn, plyUserByPathKey])

    const menuCanTruncate = moveMenu?.canTruncate
    const menuCanDeleteLeaf = moveMenu?.canDeleteLeaf
    const menuCanDeleteBranch = moveMenu?.canDeleteBranch
    const menuCanPromote = moveMenu?.canPromote
    const menuCanDemote = moveMenu?.canDemote
    const menuInVariation = moveMenu?.inVariation
    const canCopyMainLine = Boolean(formatMainLinePgnMovetext(treeRoot))
    const canCopyWithVariations = Boolean(formatTreePgnMovetext(treeRoot))

    const atStart = cursorPath.length === 0
    const showLegend = Boolean(classificationByPathKey)

    return (
        <Paper
            variant="outlined"
            sx={{
                p: 0,
                display: 'flex',
                flexDirection: 'column',
                minHeight: movetextVisible ? 280 : 0,
                maxHeight: movetextVisible ? maxHeight : 'none',
                width: '100%',
                maxWidth: '100%',
                minWidth: 0,
                boxSizing: 'border-box',
            }}
        >
            <Box sx={{ px: 1.5, pt: 1.5, pb: 1, borderBottom: 1, borderColor: 'divider' }}>
                <Box
                    sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 1,
                        flexWrap: 'wrap',
                    }}
                >
                    <Typography variant="subtitle2">PGN</Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexWrap: 'wrap' }}>
                        <Tooltip title="Encabezado del PGN">
                            <IconButton
                                size="small"
                                aria-label="Encabezado del PGN"
                                onClick={() => setHeadersOpen(true)}
                            >
                                <TableChartOutlined fontSize="small" />
                            </IconButton>
                        </Tooltip>
                        {onToggleMovetext && (
                            <Button
                                size="small"
                                variant="text"
                                onClick={onToggleMovetext}
                                aria-pressed={movetextVisible}
                            >
                                {movetextVisible ? 'Ocultar panel PGN' : 'Mostrar panel PGN'}
                            </Button>
                        )}
                        {onForkPositionToCatalog && (
                            <Tooltip title="Crea una partida nueva con la posición del cursor y las variantes que siguen desde ahí">
                                <span>
                                    <Button
                                        size="small"
                                        variant="outlined"
                                        disabled={forkPositionBusy}
                                        onClick={onForkPositionToCatalog}
                                    >
                                        {forkPositionBusy ? 'Guardando…' : 'Guardar en Partidas'}
                                    </Button>
                                </span>
                            </Tooltip>
                        )}
                        {onHidePgnPanel && (
                            <Button
                                size="small"
                                variant="text"
                                onClick={onHidePgnPanel}
                                aria-label="Ocultar panel PGN"
                            >
                                Ocultar panel PGN
                            </Button>
                        )}
                        {onSaveStudy && (
                            <Button
                                size="small"
                                variant={studyDirty ? 'contained' : 'outlined'}
                                disabled={!studyDirty || saveStudyBusy}
                                onClick={onSaveStudy}
                            >
                                {saveStudyBusy ? 'Guardando…' : 'Guardar estudio'}
                            </Button>
                        )}
                    </Box>
                </Box>
                {saveStudyMessage && (
                    <Typography
                        variant="caption"
                        color={saveStudyMessage.startsWith('Estudio') ? 'success.main' : 'error'}
                        display="block"
                        sx={{ mt: 0.5 }}
                    >
                        {saveStudyMessage}
                    </Typography>
                )}
                {formatClassificationProgressLabel(classificationProgress) && (
                    <Typography variant="caption" color="text.secondary" display="block">
                        {formatClassificationProgressLabel(classificationProgress)}
                    </Typography>
                )}
                {movetextVisible && showLegend && <PgnLegend />}
            </Box>
            <CoachPgnHeadersDialog
                open={headersOpen}
                onClose={() => setHeadersOpen(false)}
                sourcePgn={sourcePgn}
                onSave={onSourcePgnChange}
            />
            {movetextVisible && (
            <>
            <Box
                ref={scrollContainerRef}
                onContextMenu={handlePanelContextMenu}
                sx={(theme) => ({
                    overflowY: 'auto',
                    overflowX: 'hidden',
                    flex: 1,
                    minWidth: 0,
                    maxWidth: '100%',
                    ...pgnMoveTextSx(theme),
                    p: 1,
                    scrollbarWidth: 'none',
                    msOverflowStyle: 'none',
                    '&::-webkit-scrollbar': { display: 'none' },
                })}
            >
                <Box
                    sx={{
                        lineHeight: 1.85,
                        py: 0.35,
                        px: 0.5,
                        borderRadius: 0.5,
                        bgcolor: atStart ? 'action.selected' : 'transparent',
                        mb: 0.5,
                    }}
                >
                    <InlineMove
                        half={{ san: rootPositionLabel, path: [] }}
                        selected={atStart}
                        onSelectPath={onSelectPath}
                        moveRef={atStart ? activeRef : undefined}
                    />
                    <EvalChip fen={treeRoot?.fen} evalByFen={evalByFen} />
                    {treeRoot?.pgnComment ? (
                        <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{
                                display: 'block',
                                maxHeight: 140,
                                overflow: 'auto',
                                mt: 0.5,
                                fontStyle: 'italic',
                                whiteSpace: 'pre-wrap',
                            }}
                        >
                            {treeRoot.pgnComment}
                        </Typography>
                    ) : null}
                </Box>

                {rows
                    .filter((r) => r.type === 'pair')
                    .map((row) => {
                        const wSel = row.white && isPathSelected(cursorPath, row.white.path)
                        const bSel = row.black && isPathSelected(cursorPath, row.black.path)
                        const afterBlackStart = row.black ? row.moveNum + 1 : row.moveNum
                        const whiteComment = commentTextForHalf(row.white, plyUserByPathKey)
                        const blackComment = commentTextForHalf(row.black, plyUserByPathKey)
                        const narrative = Boolean(
                            row.afterWhiteVariations?.length ||
                            row.afterBlackVariations?.length,
                        )
                        const wClass = lookupClassification(classificationByPathKey, row.white?.path)
                        const bClass = lookupClassification(classificationByPathKey, row.black?.path)
                        const rowHighlight =
                            wClass?.engineLabel === 'blunder' || bClass?.engineLabel === 'blunder'
                                ? playerMoveHighlightSx(wClass || bClass, true)
                                : wClass?.engineLabel === 'mistake' || bClass?.engineLabel === 'mistake'
                                  ? playerMoveHighlightSx(wClass || bClass, true)
                                  : {}
                        return (
                            <Box
                                key={`pair-${row.moveNum}-${row.white?.path?.join('-') ?? 'x'}`}
                                sx={{
                                    lineHeight: 1.85,
                                    py: 0.35,
                                    px: 0.5,
                                    borderBottom: 1,
                                    borderColor: 'divider',
                                    bgcolor: wSel || bSel ? 'action.hover' : 'transparent',
                                    maxWidth: '100%',
                                    minWidth: 0,
                                    overflow: 'hidden',
                                    ...rowHighlight,
                                }}
                            >
                                <Box
                                    sx={{
                                        display: 'flex',
                                        flexDirection: narrative ? 'column' : 'row',
                                        flexWrap: 'wrap',
                                        alignItems: narrative ? 'flex-start' : 'baseline',
                                        gap: narrative ? 0.25 : '2px 4px',
                                        maxWidth: '100%',
                                        minWidth: 0,
                                        whiteSpace: 'normal',
                                        wordBreak: 'break-word',
                                        overflowWrap: 'anywhere',
                                    }}
                                >
                                    {(row.white || !narrative) && (
                                        <Box sx={{ display: 'inline-flex', alignItems: 'baseline', flexWrap: 'wrap' }}>
                                            <Typography
                                                component="span"
                                                variant="body2"
                                                color="text.secondary"
                                                sx={{ mr: 0.35, userSelect: 'none' }}
                                            >
                                                {row.moveNum}.
                                            </Typography>
                                            {row.white && (
                                                <MoveHalfBlock
                                                    half={row.white}
                                                    selected={wSel}
                                                    onSelectPath={onSelectPath}
                                                    moveRef={wSel ? activeRef : undefined}
                                                    evalByFen={evalByFen}
                                                    classificationByPathKey={classificationByPathKey}
                                                    onMoveContextMenu={handleMoveContextMenu}
                                                    plyUserByPathKey={plyUserByPathKey}
                                                    suppressComment={narrative}
                                                />
                                            )}
                                        </Box>
                                    )}
                                    {narrative && <PgnCommentNote text={whiteComment} block />}
                                    <InlineVariations
                                        branches={row.afterWhiteVariations}
                                        startMoveNum={row.moveNum}
                                        cursorPath={cursorPath}
                                        onSelectPath={onSelectPath}
                                        onDeleteVariation={onDeleteVariation}
                                        onMoveContextMenu={handleMoveContextMenu}
                                        evalByFen={evalByFen}
                                        activeRef={activeRef}
                                        layout={narrative ? 'block' : 'inline'}
                                        plyUserByPathKey={plyUserByPathKey}
                                    />
                                    {narrative && (
                                        <InlineVariations
                                            branches={row.afterBlackVariations}
                                            startMoveNum={row.moveNum}
                                            cursorPath={cursorPath}
                                            onSelectPath={onSelectPath}
                                            onDeleteVariation={onDeleteVariation}
                                            onMoveContextMenu={handleMoveContextMenu}
                                            evalByFen={evalByFen}
                                            activeRef={activeRef}
                                            layout="block"
                                            plyUserByPathKey={plyUserByPathKey}
                                        />
                                    )}
                                    {row.black && (
                                        <Box sx={{ display: 'inline-flex', alignItems: 'baseline', flexWrap: 'wrap' }}>
                                            {narrative && (
                                                <Typography
                                                    component="span"
                                                    variant="body2"
                                                    color="text.secondary"
                                                    sx={{ mr: 0.35, userSelect: 'none' }}
                                                >
                                                    {row.moveNum}...
                                                </Typography>
                                            )}
                                            <MoveHalfBlock
                                                half={row.black}
                                                selected={bSel}
                                                onSelectPath={onSelectPath}
                                                moveRef={bSel ? activeRef : undefined}
                                                evalByFen={evalByFen}
                                                classificationByPathKey={classificationByPathKey}
                                                onMoveContextMenu={handleMoveContextMenu}
                                                plyUserByPathKey={plyUserByPathKey}
                                                suppressComment={narrative}
                                            />
                                        </Box>
                                    )}
                                    {narrative && <PgnCommentNote text={blackComment} block />}
                                    {!narrative && (
                                        <InlineVariations
                                            branches={row.afterBlackVariations}
                                            startMoveNum={afterBlackStart}
                                            cursorPath={cursorPath}
                                            onSelectPath={onSelectPath}
                                            onDeleteVariation={onDeleteVariation}
                                            onMoveContextMenu={handleMoveContextMenu}
                                            evalByFen={evalByFen}
                                            activeRef={activeRef}
                                            plyUserByPathKey={plyUserByPathKey}
                                        />
                                    )}
                                </Box>
                            </Box>
                        )
                    })}
                {resultLabel && (
                    <Typography
                        variant="body2"
                        sx={{
                            py: 0.35,
                            px: 0.5,
                            fontWeight: 700,
                        }}
                    >
                        {resultLabel}
                    </Typography>
                )}
            </Box>
            <Menu
                open={moveMenu != null}
                onClose={closeMoveMenu}
                anchorReference="anchorPosition"
                anchorPosition={
                    moveMenu != null
                        ? { top: moveMenu.mouseY, left: moveMenu.mouseX }
                        : undefined
                }
                slotProps={{
                    paper: {
                        sx: (theme) => pgnMoveTextSx(theme),
                    },
                }}
            >
                {canCopyMainLine && (
                    <MenuItem
                        sx={(theme) => pgnMoveTextSx(theme)}
                        onClick={() => {
                            void handleCopyMainLine()
                        }}
                    >
                        <ContentCopy fontSize="small" sx={{ mr: 1, opacity: 0.7 }} />
                        Copiar variante principal
                    </MenuItem>
                )}
                {canCopyWithVariations && (
                    <MenuItem
                        sx={(theme) => pgnMoveTextSx(theme)}
                        onClick={() => {
                            void handleCopyWithVariations()
                        }}
                    >
                        <ContentCopy fontSize="small" sx={{ mr: 1, opacity: 0.7 }} />
                        Copiar PGN con variantes
                    </MenuItem>
                )}
                {menuCanPromote && (
                    <MenuItem
                        sx={(theme) => pgnMoveTextSx(theme)}
                        onClick={() => {
                            onPromoteToMainLine(moveMenu.half.path)
                            closeMoveMenu()
                        }}
                    >
                        Pasar a línea principal
                    </MenuItem>
                )}
                {menuCanDemote && (
                    <MenuItem
                        sx={(theme) => pgnMoveTextSx(theme)}
                        onClick={() => {
                            onDemoteMainLine(moveMenu.half.path)
                            closeMoveMenu()
                        }}
                    >
                        Pasar a variante secundaria
                    </MenuItem>
                )}
                {menuCanTruncate && (
                    <MenuItem
                        sx={(theme) => pgnMoveTextSx(theme)}
                        onClick={() => {
                            onTruncateForward(moveMenu.half.path)
                            closeMoveMenu()
                        }}
                    >
                        {menuInVariation
                            ? 'Borrar jugadas desde aquí en la variante…'
                            : 'Borrar jugadas desde aquí…'}
                    </MenuItem>
                )}
                {menuCanDeleteLeaf && (
                    <MenuItem
                        sx={(theme) => pgnMoveTextSx(theme)}
                        onClick={() => {
                            onDeleteVariationMove(moveMenu.half.path)
                            closeMoveMenu()
                        }}
                    >
                        {menuInVariation
                            ? 'Borrar esta jugada de la variante'
                            : 'Borrar esta jugada'}
                    </MenuItem>
                )}
                {menuCanDeleteBranch && (
                    <MenuItem
                        sx={(theme) => pgnMoveTextSx(theme)}
                        onClick={() => {
                            onDeleteVariation(
                                moveMenu.variationHeadPath?.length
                                    ? moveMenu.variationHeadPath
                                    : moveMenu.half.path,
                            )
                            closeMoveMenu()
                        }}
                    >
                        Quitar variante completa
                    </MenuItem>
                )}
            </Menu>
            </>
            )}
        </Paper>
    )
}
