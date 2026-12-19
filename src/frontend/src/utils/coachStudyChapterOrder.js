export function moveChapterIds(gameIds, fromId, toId) {
    const ids = [...gameIds]
    const from = ids.indexOf(fromId)
    const to = ids.indexOf(toId)
    if (from < 0 || to < 0 || from === to) return ids
    ids.splice(from, 1)
    ids.splice(to, 0, fromId)
    return ids
}
