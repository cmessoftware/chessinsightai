import { describe, expect, it } from 'vitest'
import { missingImportUserMessage } from './module07Service.js'

const technical = 'Lichess API: Lichess HTTP 404: {"error":"Not found"}'

describe('missingImportUserMessage', () => {
    it('lichess 404 becomes the username sentence', () => {
        expect(missingImportUserMessage('Lichess', 'cmess', technical)).toBe(
            'El usuario de Lichess cmess no existe',
        )
    })

    it('chess.com 404 becomes the username sentence', () => {
        expect(
            missingImportUserMessage('Chess.com', 'cmess', 'Chess.com HTTP 404'),
        ).toBe('El usuario de Chess.com cmess no existe')
    })

    it('other errors stay as returned', () => {
        expect(missingImportUserMessage('Lichess', 'cmess', 'Indicá el usuario de Lichess.')).toBe(
            'Indicá el usuario de Lichess.',
        )
    })
})
