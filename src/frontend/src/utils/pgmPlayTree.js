import { buildReplayFromPgn } from './coachPgnReplay.js'
import { buildTreeFromPgn } from './coachPgnTreeParse.js'
import { buildTreeFromMainLine, createEmptyRoot, getNodeAtPath } from './coachVariationTree.js'

/** Copy `pgnComment` along main line (child index 0) for PGM hints/comments. */
export function mergeMainLineComments(sourceRoot, targetRoot) {
    if (!sourceRoot || !targetRoot) return targetRoot
    let srcPath = []
    let tgtPath = []
    for (let guard = 0; guard < 600; guard += 1) {
        const srcNode = getNodeAtPath(sourceRoot, srcPath)
        const tgtNode = getNodeAtPath(targetRoot, tgtPath)
        if (!tgtNode) break
        const comment = String(srcNode?.pgnComment || '').trim()
        if (comment && !String(tgtNode.pgnComment || '').trim()) {
            tgtNode.pgnComment = comment
        }
        if (!srcNode?.children?.length || !tgtNode?.children?.length) break
        srcPath = [...srcPath, 0]
        tgtPath = [...tgtPath, 0]
    }
    return targetRoot
}

/**
 * PGM play must validate against the import main line (children[0] chain).
 * Full PGN trees may order variations first — merge comments from parse tree.
 */
export function buildPgmPlayTree(pgnText) {
    const built = buildReplayFromPgn(pgnText)
    if (built.error) {
        return { error: built.error, tree: createEmptyRoot(built.fens?.[0]) }
    }
    let tree = buildTreeFromMainLine(built.fens, built.ucis, built.moves)
    const parsed = buildTreeFromPgn(pgnText)
    if (!parsed.error && parsed.tree?.children?.length) {
        tree = mergeMainLineComments(parsed.tree, tree)
    }
    return { error: null, tree }
}