import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Box } from '@mui/material'
import { Chessboard } from 'react-chessboard'
import {
    mergeSquareStyles,
    removeSquareCircleMark,
    squareCircleColorFromMouseEvent,
    squareCircleMarksToStyles,
    toggleSquareCircleMark,
} from '../../utils/coachBoardSquareCircles.js'
import { applyTapToMove, tapSelectionStyles } from '../../utils/coachTapToMove.js'

/**
 * Vite/React board aligned with docs/ai_chess_coach_course/ui/chessinsight_board/CONTRACT.md
 * Jupyter uses the same props via Chessground (vanilla JS).
 *
 * FEAT-075: squareCircles + onSquareCirclesChange — right-click rings; left-click clears mark
 * when no piece is selected.
 * FEAT-119: tap or click origin, then a legal destination. Same onMove as drag and drop.
 */
export default function ChessinsightBoard({
    fen,
    orientation = 'white',
    lastMove = null,
    viewOnly = false,
    onMove,
    boardWidth = 420,
    boardId = 'chessinsight-board',
    squareCircles = null,
    onSquareCirclesChange = null,
    enableSquareCircles = false,
}) {
    const circleMode = enableSquareCircles || typeof onSquareCirclesChange === 'function'
    const tapToMove = !viewOnly && typeof onMove === 'function'
    const [selectedSquare, setSelectedSquare] = useState(null)
    const dragActiveRef = useRef(false)
    const dragMovedRef = useRef(false)

    useEffect(() => {
        setSelectedSquare(null)
    }, [fen, viewOnly])

    const lastMoveStyles = useMemo(() => squaresFromUci(lastMove), [lastMove])
    const tapStyles = useMemo(
        () => (tapToMove ? tapSelectionStyles(fen, selectedSquare) : {}),
        [tapToMove, fen, selectedSquare],
    )
    const circleStyles = useMemo(
        () => squareCircleMarksToStyles(squareCircles),
        [squareCircles],
    )
    const squareStyles = useMemo(
        () => mergeSquareStyles(mergeSquareStyles(lastMoveStyles, tapStyles), circleStyles),
        [lastMoveStyles, tapStyles, circleStyles],
    )

    const handleSquareClick = useCallback(
        ({ square }) => {
            if (!tapToMove) return
            if (dragActiveRef.current || dragMovedRef.current) {
                dragMovedRef.current = false
                return
            }
            const step = applyTapToMove({
                fen,
                selected: selectedSquare,
                square,
                circleMarked: Boolean(squareCircles?.[square]),
            })
            setSelectedSquare(step.selected)
            if (step.clearCircle) {
                onSquareCirclesChange?.(removeSquareCircleMark(squareCircles, square))
            }
            if (step.move) {
                onMove({ from: step.move.from, to: step.move.to, fen })
            }
        },
        [tapToMove, fen, selectedSquare, squareCircles, onSquareCirclesChange, onMove],
    )

    const handleSquareMouseDown = useCallback(
        ({ square }, e) => {
            if (!circleMode || viewOnly) return
            if (e.button === 0) return
            const colorKey = squareCircleColorFromMouseEvent(e)
            if (!colorKey) return
            e.preventDefault()
            e.stopPropagation()
            const next = toggleSquareCircleMark(squareCircles, square, colorKey)
            onSquareCirclesChange?.(next)
        },
        [circleMode, viewOnly, squareCircles, onSquareCirclesChange],
    )

    const options = useMemo(
        () => ({
            id: boardId,
            position: fen,
            boardOrientation: orientation === 'black' ? 'black' : 'white',
            allowDragging: !viewOnly,
            dragActivationDistance: 8,
            animationDurationInMs: 200,
            squareStyles,
            squareStyle: {
                aspectRatio: '1 / 1',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                position: 'relative',
                minWidth: 0,
                minHeight: 0,
            },
            boardStyle: {
                width: '100%',
                height: '100%',
                maxWidth: '100%',
            },
            onPieceDrag: () => {
                dragActiveRef.current = true
            },
            onPieceDrop: ({ sourceSquare, targetSquare }) => {
                const realDrop = Boolean(targetSquare && targetSquare !== sourceSquare)
                dragActiveRef.current = false
                if (realDrop) {
                    dragMovedRef.current = true
                    setTimeout(() => {
                        dragMovedRef.current = false
                    }, 0)
                    setSelectedSquare(null)
                }
                if (viewOnly || !realDrop) return false
                if (onMove) {
                    return onMove({ from: sourceSquare, to: targetSquare, fen }) === true
                }
                return true
            },
            ...(tapToMove ? { onSquareClick: handleSquareClick } : {}),
            ...(circleMode
                ? {
                      onSquareMouseDown: handleSquareMouseDown,
                  }
                : {}),
        }),
        [
            boardId,
            fen,
            orientation,
            viewOnly,
            squareStyles,
            onMove,
            tapToMove,
            handleSquareClick,
            circleMode,
            handleSquareMouseDown,
        ],
    )

    return (
        <Box
            data-coach-board-square
            sx={{
                width: boardWidth,
                maxWidth: '100%',
                aspectRatio: '1 / 1',
                flexShrink: 0,
                position: 'relative',
            }}
            onContextMenu={
                circleMode
                    ? (e) => {
                          e.preventDefault()
                      }
                    : undefined
            }
        >
            <Chessboard options={options} />
        </Box>
    )
}

function squaresFromUci(uci) {
    if (!uci || String(uci).length < 4) {
        return {}
    }
    const from = uci.slice(0, 2)
    const to = uci.slice(2, 4)
    const paint = { backgroundColor: 'rgba(255, 255, 0, 0.45)' }
    return { [from]: paint, [to]: paint }
}
