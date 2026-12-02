import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import PgmAttemptChart from '../components/coach/PgmAttemptChart.jsx'
import { pgmAttemptChartLayout, pgmAttemptSeries } from './pgmAttemptChart.js'

const newestFirst = [
    { id: 3, score: 90, average_cp_loss: 12, created_at: '2026-12-01T12:00:00Z' },
    { id: 2, score: 40, average_cp_loss: 80, created_at: '2026-12-01T11:00:00Z' },
    { id: 1, score: 70, average_cp_loss: 30, created_at: '2026-12-01T10:00:00Z' },
]

describe('pgmAttemptSeries', () => {
    it('needs two attempts', () => {
        expect(pgmAttemptSeries([])).toBeNull()
        expect(pgmAttemptSeries([{ id: 1, score: 80, created_at: '2026-12-01T10:00:00Z' }])).toBeNull()
    })

    it('orders oldest first even when the API returns newest first', () => {
        const series = pgmAttemptSeries(newestFirst)
        expect(series.map((point) => point.attempt)).toEqual([1, 2, 3])
        expect(series.map((point) => point.score)).toEqual([70, 40, 90])
    })
})

describe('pgmAttemptChartLayout', () => {
    it('places a higher score above a lower one on a 0–100 scale', () => {
        const layout = pgmAttemptChartLayout(newestFirst)
        expect(layout.points[0].x).toBeLessThan(layout.points[2].x)
        expect(layout.points[2].y).toBeLessThan(layout.points[1].y)
        expect(layout.yTicks.map((tick) => tick.score)).toEqual([0, 50, 100])
        expect(layout.xTicks.map((tick) => tick.label)).toEqual(['1', '2', '3'])
    })
})

describe('PgmAttemptChart', () => {
    it('draws the curve once there are two attempts', () => {
        const html = renderToStaticMarkup(createElement(PgmAttemptChart, { items: newestFirst }))
        expect(html).toContain('Evolución del puntaje')
        expect(html.match(/<polyline /g)).toHaveLength(1)
        expect(html).toContain('Intento 1: 70/100')
    })

    it('explains that the curve waits for a second attempt', () => {
        const html = renderToStaticMarkup(
            createElement(PgmAttemptChart, {
                items: [{ id: 1, score: 80, created_at: '2026-12-01T10:00:00Z' }],
            }),
        )
        expect(html).toContain('a partir del segundo intento')
        expect(html).not.toContain('<polyline')
    })
})
