import { describe, expect, it } from 'vitest'
import { filterCoachStudies } from './coachStudyFilters.js'

const studies = [
    { study_name: 'Carlsen finales', chapter_count: 3 },
    { study_name: 'Caruana táctica', chapter_count: 1 },
    { study_name: 'Aperturas *raras*', chapter_count: 8 },
]

describe('filterCoachStudies', () => {
    it('returns every study when the filters are empty', () => {
        expect(filterCoachStudies(studies, {})).toEqual(studies)
    })

    it('ignores a name shorter than 3 characters and treats * as text', () => {
        expect(filterCoachStudies(studies, { name: 'ca' })).toEqual(studies)
        expect(filterCoachStudies(studies, { name: 'car' }).map((row) => row.study_name)).toEqual([
            'Carlsen finales',
            'Caruana táctica',
        ])
        expect(filterCoachStudies(studies, { name: '*ra' }).map((row) => row.study_name)).toEqual([
            'Aperturas *raras*',
        ])
    })

    it('keeps studies inside the chapter range', () => {
        expect(
            filterCoachStudies(studies, { chapterMin: '2', chapterMax: '3' }).map((row) => row.study_name),
        ).toEqual(['Carlsen finales'])
        expect(filterCoachStudies(studies, { chapterMin: '9' })).toEqual([])
        expect(filterCoachStudies(studies, { chapterMax: 'x' })).toEqual(studies)
    })
})
