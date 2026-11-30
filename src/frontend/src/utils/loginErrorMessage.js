export const LOGIN_CREDENTIALS_ERROR = 'Credenciales inválidas'
export const LOGIN_CONNECTION_ERROR =
    'No pudimos conectar con el servicio. Intentá de nuevo en unos minutos.'

function isBrowserNetworkFailure(message) {
    const text = String(message || '')
    return (
        text === 'Failed to fetch' ||
        text === 'Load failed' ||
        text.startsWith('NetworkError')
    )
}

/** Message shown on the login form. Never forwards server traces or driver errors. */
export function messageForLoginFailure(status, body, thrownMessage) {
    if (
        thrownMessage === LOGIN_CREDENTIALS_ERROR ||
        thrownMessage === LOGIN_CONNECTION_ERROR
    ) {
        return thrownMessage
    }
    if (isBrowserNetworkFailure(thrownMessage) || !status || status >= 500) {
        return LOGIN_CONNECTION_ERROR
    }
    if (status === 401) return LOGIN_CREDENTIALS_ERROR
    const text = body?.message
    if (typeof text === 'string' && text.trim() && text.length <= 160 && !text.includes('\n')) {
        return text.trim()
    }
    return LOGIN_CONNECTION_ERROR
}
