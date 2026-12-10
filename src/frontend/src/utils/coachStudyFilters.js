/**
 * FEAT-131: filter the Estudios grid already loaded for the current user.
 * Name matches FEAT-113: empty or fewer than 3 characters does not filter, and `*` is literal.
 */

function chapterBound(raw) {
    const text = String(raw ?? '').trim()
    if (!/^\d+$/.test(text)) return null
    return Number(text)
}

/**
 * @param {Array<{ study_name?: string, chapter_count?: number }>} studies
 * @param {{ name?: string, chapterMin?: string, chapterMax?: string }} filters
 */
export function filterCoachStudies(studies, filters) {
    const query = String(filters?.name || '').trim()
    const needle = query.length >= 3 ? query.toLowerCase() : ''
    const min = chapterBound(filters?.chapterMin)
    const max = chapterBound(filters?.chapterMax)
    return (studies || []).filter((study) => {
        if (needle && !String(study.study_name || '').toLowerCase().includes(needle)) return false
        const count = Number(study.chapter_count) || 0
        if (min != null && count < min) return false
        if (max != null && count > max) return false
        return true
    })
}
