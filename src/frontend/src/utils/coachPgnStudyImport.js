import {
    extractPgnHeadersBlock,
    listPgnHeaderRows,
    parsePgnHeaderTags,
    replacePgnHeaders,
} from './pgnHeaders.js'

export const STUDY_IMPORT_NAME_MAX = 200
export const STUDY_IMPORT_DESCRIPTION_MAX = 4000

/** Same boundary as the API: a blank line before the next tag block. */
export function splitPgnGameChunks(pgnText) {
    const stripped = String(pgnText || '').replace(/^\uFEFF/, '').trim()
    if (!stripped) return []
    return stripped
        .split(/\n\s*\n(?=\[)/)
        .map((chunk) => chunk.trim())
        .filter(Boolean)
}

/** StudyName when the text is exactly one game; null when empty or a batch. */
export function studyNameFromSingleGame(pgnText) {
    const chunks = splitPgnGameChunks(pgnText)
    if (chunks.length !== 1) return null
    return parsePgnHeaderTags(chunks[0]).StudyName || ''
}

/** Brace delimiters would end the PGN comment. Blank lines look like a new game. */
export function escapePgnComment(text) {
    return String(text || '')
        .replaceAll('{', '(')
        .replaceAll('}', ')')
        .replace(/\n{2,}/g, '\n')
        .trim()
}

function movetextOf(chunk) {
    const text = String(chunk || '').replace(/^\uFEFF/, '')
    const headers = extractPgnHeadersBlock(text)
    if (!headers) return { headers: '', movetext: text.trim() }
    const idx = text.indexOf(headers)
    const movetext = text.slice(idx + headers.length).replace(/^(?:\r?\n)+/, '')
    return { headers, movetext }
}

function withMovetext(headers, movetext) {
    const body = String(movetext || '').trim()
    if (!headers) return body
    if (!body) return headers
    return `${headers}\n\n${body}`
}

function leadingBraceComments(movetext) {
    const bodies = []
    let i = 0
    const s = String(movetext || '')
    while (i < s.length && /\s/.test(s[i])) i += 1
    while (i < s.length && s[i] === '{') {
        const end = s.indexOf('}', i + 1)
        if (end < 0) break
        bodies.push(s.slice(i + 1, end))
        i = end + 1
        while (i < s.length && /[ \t]/.test(s[i])) i += 1
    }
    return bodies
}

function descriptionAlreadyPresent(movetext, escaped) {
    const want = escaped.trim()
    if (!want) return true
    return leadingBraceComments(movetext).some((raw) => {
        const body = raw.trim()
        return body === want || body.startsWith(`${want}\n`)
    })
}

function withStudyName(chunk, name) {
    const rows = listPgnHeaderRows(chunk).map((row) => ({ tag: row.tag, value: row.value }))
    const existing = rows.findIndex((row) => row.tag === 'StudyName')
    if (existing >= 0) rows[existing] = { tag: 'StudyName', value: name }
    else rows.push({ tag: 'StudyName', value: name })
    return replacePgnHeaders(chunk, rows)
}

function insertInitialDescription(chunk, description) {
    const escaped = escapePgnComment(description)
    if (!escaped) return chunk
    const { headers, movetext } = movetextOf(chunk)
    if (descriptionAlreadyPresent(movetext, escaped)) return withMovetext(headers, movetext)
    const hasComment = leadingBraceComments(movetext).length > 0
    const block = hasComment ? `{${escaped}\n}` : `{${escaped}}`
    const rest = movetext.trimStart()
    const glued = hasComment || !rest ? `${block}${rest}` : `${block} ${rest}`
    return withMovetext(headers, glued)
}

/**
 * Optional study title and initial-position description for a PGN import.
 * Empty fields leave that part of each game unchanged.
 */
export function applyPgnStudyImport(pgnText, { studyName = '', description = '' } = {}) {
    const name = String(studyName || '').trim()
    const desc = String(description || '').trim()
    if (name.length > STUDY_IMPORT_NAME_MAX) {
        return {
            ok: false,
            error: `El título del estudio es demasiado largo (máx. ${STUDY_IMPORT_NAME_MAX} caracteres).`,
        }
    }
    if (desc.length > STUDY_IMPORT_DESCRIPTION_MAX) {
        return {
            ok: false,
            error: `La descripción es demasiado larga (máx. ${STUDY_IMPORT_DESCRIPTION_MAX} caracteres).`,
        }
    }
    const original = String(pgnText || '')
    if (!name && !desc) return { ok: true, pgn: original }
    const chunks = splitPgnGameChunks(original)
    if (!chunks.length) return { ok: false, error: 'El PGN está vacío.' }
    const next = chunks.map((chunk) => {
        const named = name ? withStudyName(chunk, name) : chunk
        return desc ? insertInitialDescription(named, desc) : named
    })
    return { ok: true, pgn: next.join('\n\n') }
}
