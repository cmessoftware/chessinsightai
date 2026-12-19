import React from 'react'
import { Box } from '@mui/material'
import { glyphBadgeBox, nagBadgeColors } from '../../utils/coachMoveGlyph.js'

/** FEAT-091: NAG glyph on the top-right of the piece that just moved. */
export default function CoachMoveGlyph({ square, nag, orientation = 'white', boardWidth }) {
    const symbol = String(nag || '').trim()
    if (!square || !symbol || !boardWidth) return null
    const box = glyphBadgeBox(square, orientation, boardWidth)
    const colors = nagBadgeColors(symbol)
    return (
        <Box
            aria-label={`Símbolo ${symbol}`}
            sx={{
                position: 'absolute',
                left: box.left,
                top: box.top,
                width: box.size,
                height: box.size,
                borderRadius: '50%',
                bgcolor: colors.bg,
                color: colors.fg,
                fontSize: symbol.length > 1 ? box.size * 0.34 : box.size * 0.48,
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                pointerEvents: 'none',
                zIndex: 2,
                lineHeight: 1,
                boxShadow: '0 0 0 1px rgba(0,0,0,0.28)',
            }}
        >
            {symbol}
        </Box>
    )
}
