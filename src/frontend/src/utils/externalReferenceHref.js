/** Allow only http(s) and mailto in reference notes. */
export function safeReferenceHref(href) {
    const text = String(href || '').trim()
    if (/^https?:\/\//i.test(text)) return text
    if (/^mailto:/i.test(text)) return text
    return null
}
