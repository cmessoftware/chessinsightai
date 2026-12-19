import { Box, Typography } from '@mui/material'
import { EVAL_BAR_SLOT_PX, evalBarWhiteShare, formatEvalBarCp } from '../../utils/coachEvalBar.js'

/**
 * FEAT-135: barra vertical a la izquierda del tablero.
 * El lado de abajo sigue la orientación: blancas abajo si el tablero está en blancas.
 */
export default function CoachEvalBar({ score, orientation = 'white', height }) {
    const whiteShare = evalBarWhiteShare(score)
    const label = formatEvalBarCp(score)
    const whiteAtBottom = orientation !== 'black'
    const bottomShare = whiteAtBottom ? whiteShare : 1 - whiteShare
    const bottomColor = whiteAtBottom ? '#f4f4f4' : '#3a3733'
    const topColor = whiteAtBottom ? '#3a3733' : '#f4f4f4'

    return (
        <Box
            sx={{
                position: 'relative',
                width: EVAL_BAR_SLOT_PX - 6,
                height,
                flexShrink: 0,
            }}
            aria-label={`Evaluación ${label} centipeones`}
        >
            <Box
                sx={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    borderRadius: 0.5,
                    overflow: 'hidden',
                    border: 1,
                    borderColor: 'divider',
                    bgcolor: topColor,
                }}
            >
                <Box sx={{ flex: 1, bgcolor: topColor }} />
                <Box sx={{ height: `${Math.round(bottomShare * 1000) / 10}%`, bgcolor: bottomColor }} />
            </Box>
            <Typography
                variant="caption"
                sx={{
                    position: 'absolute',
                    top: 4,
                    left: 0,
                    right: 0,
                    textAlign: 'center',
                    fontSize: 10,
                    fontWeight: 700,
                    lineHeight: 1.1,
                    color: '#1a1a1a',
                    textShadow: '0 0 3px #fff, 0 0 3px #fff',
                }}
            >
                {label}
            </Typography>
        </Box>
    )
}
