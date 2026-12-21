import api from './api.js'
import { parseApiDetail } from './module07Service.js'

function wrap(err, fallback) {
    const detail = parseApiDetail(err) || ''
    if (
        !detail ||
        detail.includes('Traceback') ||
        detail.includes('NotImplementedError') ||
        detail.includes('File "') ||
        detail.length > 180
    ) {
        throw new Error(fallback)
    }
    throw new Error(detail)
}

export async function createSparringSession(body) {
    try {
        const { data } = await api.post('/api/v1/sparring/sessions', body)
        return data
    } catch (err) {
        wrap(err, 'No se pudo crear la sesión de sparring.')
    }
}

export async function fetchSparringSession(sessionId) {
    try {
        const { data } = await api.get(`/api/v1/sparring/sessions/${encodeURIComponent(sessionId)}`)
        return data
    } catch (err) {
        wrap(err, 'No se pudo leer la sesión de sparring.')
    }
}

export async function startSparringSession(sessionId) {
    try {
        const { data } = await api.post(
            `/api/v1/sparring/sessions/${encodeURIComponent(sessionId)}/start`,
        )
        return data
    } catch (err) {
        wrap(err, 'No se pudo iniciar la sesión de sparring.')
    }
}

export async function playSparringMove(sessionId, body) {
    try {
        const { data } = await api.post(
            `/api/v1/sparring/sessions/${encodeURIComponent(sessionId)}/moves`,
            body,
        )
        return data
    } catch (err) {
        wrap(err, 'No se pudo registrar la jugada.')
    }
}

export async function fetchAdjournedSparringSessions() {
    try {
        const { data } = await api.get('/api/v1/sparring/sessions')
        return data?.items || []
    } catch (err) {
        wrap(err, 'No se pudieron leer las partidas suspendidas.')
    }
}

export async function adjournSparringSession(sessionId) {
    try {
        const { data } = await api.post(
            `/api/v1/sparring/sessions/${encodeURIComponent(sessionId)}/adjourn`,
        )
        return data
    } catch (err) {
        wrap(err, 'No se pudo suspender la partida.')
    }
}

export async function finishSparringSession(sessionId, reason = 'resign') {
    try {
        const { data } = await api.post(
            `/api/v1/sparring/sessions/${encodeURIComponent(sessionId)}/finish`,
            { reason },
        )
        return data
    } catch (err) {
        wrap(err, 'No se pudo cerrar la sesión de sparring.')
    }
}

export async function requestSparringAnalysis(sessionId) {
    try {
        const { data } = await api.post(
            `/api/v1/sparring/sessions/${encodeURIComponent(sessionId)}/analysis`,
        )
        return data
    } catch (err) {
        wrap(err, 'No se pudo pedir el análisis de la partida.')
    }
}

export async function fetchSparringAnalysis(sessionId) {
    try {
        const { data } = await api.get(
            `/api/v1/sparring/sessions/${encodeURIComponent(sessionId)}/analysis`,
        )
        return data
    } catch (err) {
        wrap(err, 'No se pudo leer el análisis de la partida.')
    }
}
