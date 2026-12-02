import { describe, expect, it } from 'vitest'
import {
    LOGIN_CONNECTION_ERROR,
    LOGIN_CREDENTIALS_ERROR,
    messageForLoginFailure,
} from './loginErrorMessage.js'

describe('messageForLoginFailure', () => {
    it('keeps a wrong password as invalid credentials', () => {
        expect(messageForLoginFailure(401, { message: 'Credenciales inválidas' })).toBe(
            LOGIN_CREDENTIALS_ERROR,
        )
    })

    it('hides a database failure behind a connection message', () => {
        expect(
            messageForLoginFailure(503, {
                message: 'connection to server at "ep-hidden.neon.tech" failed',
                detail: 'Traceback (most recent call last):\n  File "auth.py"',
            }),
        ).toBe(LOGIN_CONNECTION_ERROR)
    })

    it('keeps the credentials message after the request is already classified', () => {
        expect(messageForLoginFailure(undefined, {}, LOGIN_CREDENTIALS_ERROR)).toBe(
            LOGIN_CREDENTIALS_ERROR,
        )
    })

    it('does not show a browser network error', () => {
        expect(messageForLoginFailure(0, {}, 'Failed to fetch')).toBe(LOGIN_CONNECTION_ERROR)
    })
})
