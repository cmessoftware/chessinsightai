import { useEffect, useRef } from 'react'
import { formatTreePgnMovetext } from '../utils/coachPgnExport.js'
import {
    buildStudyPgnFromTree,
    extractMovetextFromPgn,
    studyPgnMatchesTree,
} from '../utils/coachPgnTreeParse.js'
import {
    clearCoachStudyDraft,
    saveCoachStudyDraft,
} from '../utils/coachStudyDraftSession.js'
import { patchCoachGameStudyPgn } from '../services/module07Service.js'
import { setCoachStudyFlush } from '../utils/coachStudySaveGate.js'

const AUTO_SAVE_MS = 1200

/**
 * FEAT-066: debounced server save + session draft so F5 keeps work in the same tab session.
 */
export function useCoachStudyPersistence({
    gameId,
    treeRoot,
    effectiveSourcePgn,
    gameMeta,
    plyUserByPathKey,
    onGameMetaChange,
}) {
    const saveTimerRef = useRef(null)
    const savingRef = useRef(false)
    const lastSavedRef = useRef(null)
    const pendingRef = useRef(null)

    const savePending = async () => {
        const pending = pendingRef.current
        if (!pending?.pgnText || !pending.gameId) return { ok: true }
        if (pending.pgnText === lastSavedRef.current) {
            pendingRef.current = null
            return { ok: true }
        }
        savingRef.current = true
        try {
            const updated = await patchCoachGameStudyPgn(pending.gameId, pending.pgnText)
            lastSavedRef.current = pending.pgnText
            pendingRef.current = null
            clearCoachStudyDraft(pending.gameId)
            pending.onSaved?.(updated)
            return { ok: true }
        } catch {
            return {
                ok: false,
                error: 'No se pudo guardar el capítulo. Seguí en este capítulo.',
            }
        } finally {
            savingRef.current = false
        }
    }

    useEffect(() => {
        const unregister = setCoachStudyFlush(async () => {
            if (saveTimerRef.current) {
                clearTimeout(saveTimerRef.current)
                saveTimerRef.current = null
            }
            if (savingRef.current) {
                return {
                    ok: false,
                    error: 'El capítulo todavía se está guardando. Esperá un momento.',
                }
            }
            return savePending()
        })
        if (gameMeta?.id && String(gameMeta.id) !== String(gameId)) {
            pendingRef.current = null
            return unregister
        }
        if (!gameId || !effectiveSourcePgn || !treeRoot?.children?.length) {
            pendingRef.current = null
            return unregister
        }

        const options = {
            result: gameMeta?.result ?? null,
            plyUserByPathKey,
        }
        const dirty = !studyPgnMatchesTree(
            effectiveSourcePgn,
            treeRoot,
            effectiveSourcePgn,
            options,
        )
        if (!dirty) {
            pendingRef.current = null
            return unregister
        }
        const sourceMoves = extractMovetextFromPgn(effectiveSourcePgn)
        const exportedMoves = formatTreePgnMovetext(treeRoot, options)
        if (sourceMoves.includes('(') && !exportedMoves.includes('(')) {
            pendingRef.current = null
            return unregister
        }

        const pgnText = buildStudyPgnFromTree(treeRoot, effectiveSourcePgn, options)
        saveCoachStudyDraft(gameId, pgnText)
        pendingRef.current = {
            gameId,
            pgnText,
            onSaved: (updated) => {
                onGameMetaChange?.({
                    ...(gameMeta || {}),
                    ...updated,
                    pgn: updated?.pgn ?? pgnText,
                })
            },
        }

        if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
        saveTimerRef.current = setTimeout(() => {
            saveTimerRef.current = null
            if (savingRef.current) return
            savePending()
        }, AUTO_SAVE_MS)

        return () => {
            unregister()
            if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
        }
    }, [
        gameId,
        treeRoot,
        effectiveSourcePgn,
        gameMeta,
        plyUserByPathKey,
        onGameMetaChange,
    ])
}
