/** Lets chapter navigation finish the debounced study save before leaving. */
let flushImpl = async () => ({ ok: true })

export function setCoachStudyFlush(fn) {
    const next = fn || (async () => ({ ok: true }))
    flushImpl = next
    return () => {
        if (flushImpl === next) flushImpl = async () => ({ ok: true })
    }
}

export function flushCoachStudySave() {
    return flushImpl()
}
