import { parsePlayerColor } from './coachEngineLabels.js'

/**
 * Color del jugador analizado (POV de evaluaciones en Coach).
 * @param {object | null | undefined} gameMeta
 * @param {object | null | undefined} [reviewPack]
 * @returns {'white' | 'black'}
 */
export function resolveCoachPlayerColor(gameMeta, reviewPack = null) {
    const explicit = reviewPack?.player_color ?? gameMeta?.player_color
    if (explicit != null && String(explicit).trim() !== '') {
        return parsePlayerColor(explicit)
    }
    const user = String(gameMeta?.player_username || '').trim().toLowerCase()
    if (user) {
        const w = String(gameMeta?.white_player || '').trim().toLowerCase()
        const b = String(gameMeta?.black_player || '').trim().toLowerCase()
        if (user === b) return 'black'
        if (user === w) return 'white'
    }
    return 'white'
}

/** @param {'white' | 'black'} color */
export function coachPlayerColorLabel(color) {
    return color === 'black' ? 'negras' : 'blancas'
}

/** Nombre del PGN que el análisis profundo usa como jugador. */
export function coachDeepAnalysisUsername(gameMeta) {
    const saved = String(gameMeta?.player_username || '').trim()
    if (saved) return saved
    const color = resolveCoachPlayerColor(gameMeta)
    const name = color === 'black' ? gameMeta?.black_player : gameMeta?.white_player
    return String(name || '').trim()
}

/** Blancas y negras del PGN, para elegir el POV en la pantalla de análisis. */
export function coachPovChoices(gameMeta) {
    const white = String(gameMeta?.white_player || '').trim()
    const black = String(gameMeta?.black_player || '').trim()
    const choices = []
    if (white) {
        choices.push({
            username: white,
            color: 'white',
            label: `${white} (blancas)`,
        })
    }
    if (black && black.toLowerCase() !== white.toLowerCase()) {
        choices.push({
            username: black,
            color: 'black',
            label: `${black} (negras)`,
        })
    }
    return choices
}

/** Nombre elegido si está en el PGN; si no, el POV guardado o el primer jugador. */
export function coachPovSelection(gameMeta, preferred) {
    const choices = coachPovChoices(gameMeta)
    const raw = preferred != null && String(preferred).trim()
        ? preferred
        : coachDeepAnalysisUsername(gameMeta)
    const want = String(raw || '').trim().toLowerCase()
    const match = choices.find((choice) => choice.username.toLowerCase() === want)
    return match?.username || choices[0]?.username || ''
}

/** @returns {'white' | 'black' | null} */
export function coachPovColor(gameMeta, username) {
    const key = String(username || '').trim().toLowerCase()
    if (!key) return null
    const choice = coachPovChoices(gameMeta).find(
        (row) => row.username.toLowerCase() === key,
    )
    return choice?.color ?? null
}
