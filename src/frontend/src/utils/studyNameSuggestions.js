/** FEAT-145: suggest existing study names from the first typed letters. */

export function filterStudyNameSuggestions(names, query) {
    const typed = String(query || '').trim().toLocaleLowerCase('es')
    const unique = []
    const seen = new Set()
    for (const raw of names || []) {
        const name = String(raw || '').trim()
        const key = name.toLocaleLowerCase('es')
        if (!name || seen.has(key)) continue
        seen.add(key)
        unique.push(name)
    }
    unique.sort((left, right) => left.localeCompare(right, 'es'))
    if (!typed) return unique
    return unique.filter((name) => name.toLocaleLowerCase('es').startsWith(typed))
}
