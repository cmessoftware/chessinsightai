export const STUDY_CHAPTER_PAGE_SIZE = 5

export function chapterPageCount(total, pageSize = STUDY_CHAPTER_PAGE_SIZE) {
    const size = Math.max(1, Number(pageSize) || STUDY_CHAPTER_PAGE_SIZE)
    const count = Math.max(0, Number(total) || 0)
    return Math.max(1, Math.ceil(count / size) || 1)
}

export function chapterPageForIndex(index, pageSize = STUDY_CHAPTER_PAGE_SIZE) {
    const size = Math.max(1, Number(pageSize) || STUDY_CHAPTER_PAGE_SIZE)
    const safeIndex = Math.max(0, Number(index) || 0)
    return Math.floor(safeIndex / size) + 1
}

export function clampChapterPage(page, total, pageSize = STUDY_CHAPTER_PAGE_SIZE) {
    const count = chapterPageCount(total, pageSize)
    const requested = Number(page) || 1
    return Math.min(count, Math.max(1, requested))
}

export function chaptersForPage(chapters, page, pageSize = STUDY_CHAPTER_PAGE_SIZE) {
    const list = Array.isArray(chapters) ? chapters : []
    const safePage = clampChapterPage(page, list.length, pageSize)
    const size = Math.max(1, Number(pageSize) || STUDY_CHAPTER_PAGE_SIZE)
    const start = (safePage - 1) * size
    return list.slice(start, start + size).map((chapter, offset) => ({
        chapter,
        chapterIndex: start + offset,
    }))
}

export function moveChapterIds(gameIds, fromId, toId) {
    const ids = [...gameIds]
    const from = ids.indexOf(fromId)
    const to = ids.indexOf(toId)
    if (from < 0 || to < 0 || from === to) return ids
    ids.splice(from, 1)
    ids.splice(to, 0, fromId)
    return ids
}
