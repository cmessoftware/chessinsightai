# ChessInsight board contract

Shared props for Jupyter (vanilla JS + Chessground) and the Vite app (`react-chessboard`).

| Prop | Type | Meaning |
|---|---|---|
| `fen` | string | Position to show |
| `orientation` | `"white"` \| `"black"` | Side at the bottom |
| `lastMove` | UCI string (`e2e4`) | Highlight last move |
| `viewOnly` | boolean | If true, pieces cannot be dragged |
| `dests` | `{ [from]: string[] }` | Legal targets (Jupyter / Chessground) |
| `onMove` | `( { from, to } ) => void` | Drop handler (React). En un tablero jugable, un tap o clic en la pieza del bando al mover y luego en un destino legal llama a este mismo callback. |

**FEAT-119:** tap o clic de origen y destino, además de arrastrar. El origen y los destinos legales se resaltan. Un segundo toque en el origen cancela; otra pieza propia cambia el origen. Un destino ilegal no mueve. Si no hay origen, el clic izquierdo en un círculo lo borra (FEAT-075). Con origen elegido, el destino legal tiene prioridad sobre el círculo. Ver [feat-119-board-tap-to-move.md](../../../ai_chess_coach/roadmap/designs/feat-119-board-tap-to-move.md).

Events (Jupyter): DOM `chessinsight-move` with `{ from, to, fen }`.

React: `src/frontend/src/components/chess/ChessinsightBoard.jsx`.
