import React, { createContext, useContext, useMemo, useState } from 'react'

const CoachStudyNavContext = createContext({
    studyChapter: false,
    setStudyChapter: () => {},
})

export function CoachStudyNavProvider({ children }) {
    const [studyChapter, setStudyChapter] = useState(false)
    const value = useMemo(() => ({ studyChapter, setStudyChapter }), [studyChapter])
    return React.createElement(CoachStudyNavContext.Provider, { value }, children)
}

export function useCoachStudyNav() {
    return useContext(CoachStudyNavContext)
}
