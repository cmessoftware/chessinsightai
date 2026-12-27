import { describe, expect, it } from 'vitest'
import { filterStudyNameSuggestions } from './studyNameSuggestions.js'

describe('filterStudyNameSuggestions', () => {
    const names = ['Ajedrez Conceptual', 'ajedrez conceptual', 'Finales', 'Aperturas']

    it('lists each study once, in order', () => {
        expect(filterStudyNameSuggestions(names, '')).toEqual([
            'Ajedrez Conceptual',
            'Aperturas',
            'Finales',
        ])
    })

    it('keeps names that start with the typed letters', () => {
        expect(filterStudyNameSuggestions(names, 'aje')).toEqual(['Ajedrez Conceptual'])
        expect(filterStudyNameSuggestions(names, 'fi')).toEqual(['Finales'])
    })
})
