"""Group owned Coach games that share a PGN StudyName into one study."""

from __future__ import annotations

import io
import re
from datetime import datetime

import chess.pgn

_TAG_LINE = re.compile(
    r'^\[([A-Za-z][A-Za-z0-9]*)\s+"((?:\\.|[^"\\])*)"\]\s*$'
)
_STUDY_LINE = re.compile(
    r'^\[StudyName\s+"(?:\\.|[^"\\])*"\][ \t]*$',
    re.MULTILINE,
)
_CHAPTER_LINE = re.compile(
    r'^\[ChapterName\s+"(?:\\.|[^"\\])*"\][ \t]*$',
    re.MULTILINE,
)

STUDY_NAME_MAX = 200


def unescape_pgn_string(raw: str) -> str:
    return str(raw or "").replace('\\"', '"').replace("\\\\", "\\")


def escape_pgn_string(value: str) -> str:
    return str(value or "").replace("\\", "\\\\").replace('"', '\\"')


def header_tag(pgn_text: str, tag: str) -> str | None:
    for raw in str(pgn_text or "").splitlines():
        match = _TAG_LINE.match(raw.strip())
        if not match or match.group(1) != tag:
            continue
        value = unescape_pgn_string(match.group(2)).strip()
        return value or None
    return None


def study_name_from_pgn(pgn_text: str) -> str | None:
    return header_tag(pgn_text, "StudyName")


def chapter_name_from_pgn(pgn_text: str) -> str | None:
    return header_tag(pgn_text, "ChapterName")


def initial_comment(pgn_text: str) -> str:
    text = str(pgn_text or "").strip()
    if not text:
        return ""
    game = chess.pgn.read_game(io.StringIO(text))
    if game is None:
        return ""
    return str(game.comment or "").strip()


def study_order_key(when: datetime, index: int) -> str:
    stamp = when.strftime("%Y%m%dT%H%M%S%f")
    return f"{stamp}:{int(index):04d}"


def replace_chapter_name(pgn_text: str, new_name: str) -> str:
    """Rewrite only the ChapterName tag. Movetext and the other headers stay put."""
    name = str(new_name or "").strip()
    if not name:
        raise ValueError("Ingresá un nombre de capítulo.")
    if len(name) > STUDY_NAME_MAX:
        raise ValueError(
            f"El nombre del capítulo es demasiado largo (máx. {STUDY_NAME_MAX} caracteres)."
        )
    text = str(pgn_text or "")
    line = f'[ChapterName "{escape_pgn_string(name)}"]'
    if _CHAPTER_LINE.search(text):
        return _CHAPTER_LINE.sub(line, text, count=1)
    headers: list[str] = []
    rest_start = 0
    lines = text.splitlines(keepends=True)
    offset = 0
    for raw in lines:
        stripped = raw.strip()
        if _TAG_LINE.match(stripped):
            headers.append(raw)
            offset += len(raw)
            rest_start = offset
            continue
        if not stripped and headers:
            offset += len(raw)
            rest_start = offset
            continue
        break
    if not headers:
        return f"{line}\n\n{text.lstrip()}"
    return f"{text[:rest_start].rstrip()}\n{line}\n{text[rest_start:].lstrip()}"


def replace_study_name(pgn_text: str, new_name: str) -> str:
    """Rewrite only the StudyName tag. Other headers and movetext stay put."""
    name = str(new_name or "").strip()
    if not name:
        raise ValueError("Ingresá un nombre de estudio.")
    if len(name) > STUDY_NAME_MAX:
        raise ValueError(
            f"El nombre de estudio es demasiado largo (máx. {STUDY_NAME_MAX} caracteres)."
        )
    text = str(pgn_text or "")
    line = f'[StudyName "{escape_pgn_string(name)}"]'
    if _STUDY_LINE.search(text):
        return _STUDY_LINE.sub(line, text, count=1)
    headers: list[str] = []
    rest_start = 0
    lines = text.splitlines(keepends=True)
    offset = 0
    for raw in lines:
        stripped = raw.strip()
        if _TAG_LINE.match(stripped):
            headers.append(raw)
            offset += len(raw)
            rest_start = offset
            continue
        if not stripped and headers:
            offset += len(raw)
            rest_start = offset
            continue
        break
    if not headers:
        return f"{line}\n\n{text.lstrip()}"
    return f"{text[:rest_start].rstrip()}\n{line}\n{text[rest_start:].lstrip()}"


def shared_description(comments: list[str]) -> str | None:
    """A description exists only when every chapter carries the same non-empty note."""
    cleaned = [str(item or "").strip() for item in comments]
    if not cleaned or any(not item for item in cleaned):
        return None
    first = cleaned[0]
    if any(item != first for item in cleaned):
        return None
    return first


def sort_chapters(chapters: list[dict]) -> list[dict]:
    def key(row: dict) -> tuple:
        order = str(row.get("study_order") or "")
        created = str(row.get("created_at") or "")
        game_id = str(row.get("game_id") or "")
        if order:
            return (0, order, game_id)
        return (1, created, game_id)

    return sorted(chapters, key=key)


def group_study_chapters(rows: list[dict]) -> list[dict]:
    """One study per exact StudyName. Chapters keep import order and stay distinct."""
    buckets: dict[str, list[dict]] = {}
    for row in rows:
        name = str(row.get("study_name") or "").strip()
        if not name:
            continue
        buckets.setdefault(name, []).append(row)
    studies = []
    for name in sorted(buckets):
        chapters = sort_chapters(buckets[name])
        description = shared_description([chapter.get("comment") or "" for chapter in chapters])
        studies.append(
            {
                "study_name": name,
                "description": description,
                "chapters": [
                    {
                        "game_id": chapter["game_id"],
                        "chapter_name": chapter.get("chapter_name") or None,
                    }
                    for chapter in chapters
                ],
            }
        )
    return studies


def study_for_game(studies: list[dict], game_id: str) -> dict | None:
    for study in studies:
        ids = [chapter["game_id"] for chapter in study["chapters"]]
        if game_id not in ids:
            continue
        return {
            "study_name": study["study_name"],
            "description": study["description"],
            "index": ids.index(game_id),
            "chapters": study["chapters"],
        }
    return None
