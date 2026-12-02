import api from './api.js'
import { parseApiDetail } from './module07Service.js'

/** PGM-FEAT-01: listado de partidas del GM, tamaño de página fijo. */
export const PGM_GAMES_PAGE_SIZE = 25

export async function fetchPgmMentors() {
    try {
        const { data } = await api.get('/api/v1/pgm/mentors')
        return data?.items ?? []
    } catch (err) {
        throw new Error(parseApiDetail(err))
    }
}

/**
 * @param {string} slug
 * @param {{ gm_color?: string, eco?: string, result?: string, has_comments?: boolean, limit?: number, offset?: number }} [query]
 */
export async function fetchPgmGame(gameId) {
    try {
        const { data } = await api.get(`/api/v1/pgm/games/${encodeURIComponent(gameId)}`)
        return data
    } catch (err) {
        throw new Error(parseApiDetail(err))
    }
}

export async function fetchPgmAttempts(gameId, gmColor) {
    try {
        const { data } = await api.get(`/api/v1/pgm/games/${encodeURIComponent(gameId)}/attempts`, {
            params: { gm_color: gmColor },
        })
        return data
    } catch (err) {
        throw new Error(parseApiDetail(err))
    }
}

export async function savePgmAttempt(gameId, body) {
    try {
        const { data } = await api.post(
            `/api/v1/pgm/games/${encodeURIComponent(gameId)}/attempts`,
            body,
        )
        return data
    } catch (err) {
        throw new Error(parseApiDetail(err))
    }
}

export async function fetchPgmMentorGames(slug, query = {}) {
    try {
        const { data } = await api.get(`/api/v1/pgm/mentors/${encodeURIComponent(slug)}/games`, {
            params: query,
        })
        return data
    } catch (err) {
        throw new Error(parseApiDetail(err))
    }
}