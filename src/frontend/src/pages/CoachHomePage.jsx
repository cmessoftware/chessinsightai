import React, { useEffect, useState } from 'react'
import { Box, CircularProgress, Typography } from '@mui/material'
import CoachGameAnalysisPage from './CoachGameAnalysisPage.jsx'
import CoachStudyWorkspace from '../components/coach/CoachStudyWorkspace.jsx'
import { CoachPageLayout } from '../components/coach/CoachSubNav.jsx'
import { listGames } from '../services/module07Service.js'
import { createStudyRootFromFen } from '../utils/coachStudyFromFen.js'
import { loadCoachLastGameId, pickCoachHomeGame } from '../utils/coachLastGameSession.js'
import { resolveCoachPlayerColor } from '../utils/coachPlayerColor.js'
import { STARTING_FEN } from '../utils/parseFenInput.js'
import {
    createEmptyRoot,
    mainLineEndPath,
} from '../utils/coachVariationTree.js'

export default function CoachHomePage() {
    const [loading, setLoading] = useState(true)
    const [gameId, setGameId] = useState(null)
    const [treeRoot, setTreeRoot] = useState(() => createEmptyRoot())
    const [cursorPath, setCursorPath] = useState([])

    useEffect(() => {
        let cancelled = false
        const run = async () => {
            setLoading(true)
            try {
                const games = await listGames()
                const pick = pickCoachHomeGame(games, loadCoachLastGameId())
                if (cancelled) return
                if (pick?.id) {
                    setGameId(pick.id)
                    return
                }
                setGameId(null)
                const built = createStudyRootFromFen(STARTING_FEN)
                if (built.ok) {
                    setTreeRoot(built.root)
                    setCursorPath(mainLineEndPath(built.root))
                }
            } finally {
                if (!cancelled) setLoading(false)
            }
        }
        run()
        return () => {
            cancelled = true
        }
    }, [])

    if (loading) {
        return (
            <CoachPageLayout>
                <Typography variant="h5" gutterBottom>
                    Coach
                </Typography>
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
                    <CircularProgress />
                </Box>
            </CoachPageLayout>
        )
    }

    if (gameId) {
        return <CoachGameAnalysisPage fixedGameId={gameId} lastGame />
    }

    const playerColor = resolveCoachPlayerColor(null)

    return (
        <CoachStudyWorkspace
            title="Coach"
            subtitle={
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    Sin partidas importadas — estudiá desde la posición inicial o importá un PGN.
                </Typography>
            }
            treeRoot={treeRoot}
            setTreeRoot={setTreeRoot}
            cursorPath={cursorPath}
            setCursorPath={setCursorPath}
            playerColor={playerColor}
            gameMeta={null}
            gameId={null}
            showCoachSubNav
            persistClassification={false}
            rootPositionLabel="Posición inicial"
            embedded={false}
        />
    )
}
