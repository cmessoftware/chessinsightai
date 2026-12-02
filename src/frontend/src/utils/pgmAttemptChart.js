/** PGM-FEAT-08: score curve across retries of the same game and GM color. */

const WIDTH = 360
const HEIGHT = 168
const PAD = { left: 36, right: 16, top: 14, bottom: 28 }

function chronological(items) {
    return (items || [])
        .filter((row) => Number.isFinite(Number(row?.score)))
        .slice()
        .sort((a, b) => {
            const ta = Date.parse(a.created_at || '') || 0
            const tb = Date.parse(b.created_at || '') || 0
            if (ta !== tb) return ta - tb
            return Number(a.id || 0) - Number(b.id || 0)
        })
}

/** Oldest attempt first. Null until there are two finished attempts. */
export function pgmAttemptSeries(items) {
    const rows = chronological(items)
    if (rows.length < 2) return null
    return rows.map((row, index) => ({
        attempt: index + 1,
        score: Number(row.score),
        averageCpLoss: row.average_cp_loss,
        createdAt: row.created_at || null,
    }))
}

export function pgmAttemptChartLayout(items) {
    const series = pgmAttemptSeries(items)
    if (!series) return null
    const innerWidth = WIDTH - PAD.left - PAD.right
    const innerHeight = HEIGHT - PAD.top - PAD.bottom
    const yAt = (score) => PAD.top + (1 - score / 100) * innerHeight
    const xAt = (index) => PAD.left + (index * innerWidth) / (series.length - 1)
    const points = series.map((point, index) => ({
        ...point,
        x: xAt(index),
        y: yAt(point.score),
    }))
    const indexes = [...new Set([0, Math.floor((series.length - 1) / 2), series.length - 1])]
    return {
        width: WIDTH,
        height: HEIGHT,
        points,
        yTicks: [0, 50, 100].map((score) => ({ score, y: yAt(score) })),
        xTicks: indexes.map((index) => ({ label: String(series[index].attempt), x: points[index].x })),
        axis: {
            left: PAD.left,
            right: WIDTH - PAD.right,
            top: PAD.top,
            bottom: HEIGHT - PAD.bottom,
        },
    }
}
