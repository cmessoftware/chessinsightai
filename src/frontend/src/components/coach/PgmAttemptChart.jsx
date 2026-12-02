import { Box, Typography } from '@mui/material'
import { pgmAttemptChartLayout } from '../../utils/pgmAttemptChart.js'

function pointTitle(point) {
    const cp =
        point.averageCpLoss == null || point.averageCpLoss === ''
            ? ''
            : ` · Δcp medio ${point.averageCpLoss}`
    return `Intento ${point.attempt}: ${point.score}/100${cp}`
}

/** Score over retries. Hidden until the second finished attempt of this game. */
export default function PgmAttemptChart({ items }) {
    const layout = pgmAttemptChartLayout(items)
    if (!layout) {
        const count = (items || []).filter((row) => Number.isFinite(Number(row?.score))).length
        if (count < 1) return null
        return (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
                El gráfico de evolución aparece a partir del segundo intento.
            </Typography>
        )
    }
    return (
        <Box sx={{ mt: 1.5, color: 'text.primary' }}>
            <Typography variant="subtitle2">Evolución del puntaje</Typography>
            <svg
                viewBox={`0 0 ${layout.width} ${layout.height}`}
                role="img"
                aria-label="Evolución del puntaje entre intentos"
                width="100%"
            >
                <line
                    x1={layout.axis.left}
                    y1={layout.axis.top}
                    x2={layout.axis.left}
                    y2={layout.axis.bottom}
                    stroke="currentColor"
                />
                <line
                    x1={layout.axis.left}
                    y1={layout.axis.bottom}
                    x2={layout.axis.right}
                    y2={layout.axis.bottom}
                    stroke="currentColor"
                />
                {layout.yTicks.map((tick) => (
                    <text
                        key={`y-${tick.score}`}
                        x={layout.axis.left - 6}
                        y={tick.y + 4}
                        textAnchor="end"
                        fontSize="11"
                        fill="currentColor"
                    >
                        {tick.score}
                    </text>
                ))}
                {layout.xTicks.map((tick) => (
                    <text
                        key={`x-${tick.label}`}
                        x={tick.x}
                        y={layout.axis.bottom + 18}
                        textAnchor="middle"
                        fontSize="11"
                        fill="currentColor"
                    >
                        {tick.label}
                    </text>
                ))}
                <polyline
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    points={layout.points.map((point) => `${point.x},${point.y}`).join(' ')}
                />
                {layout.points.map((point) => (
                    <circle key={point.attempt} cx={point.x} cy={point.y} r="5" fill="currentColor">
                        <title>{pointTitle(point)}</title>
                    </circle>
                ))}
            </svg>
            <Typography variant="caption" color="text.secondary">
                Eje horizontal: número de intento. Eje vertical: puntaje 0–100. Pasá el mouse sobre un
                punto para ver el Δcp medio.
            </Typography>
        </Box>
    )
}
