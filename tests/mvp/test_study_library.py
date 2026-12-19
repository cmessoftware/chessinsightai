"""FEAT-110: studies are StudyName groups, not a second copy of each chapter."""

from __future__ import annotations

import sys
from pathlib import Path

SRC_DIR = Path(__file__).resolve().parents[2] / "src"
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))

from modules.module07.study_library import (
    chapter_name_from_pgn,
    group_study_chapters,
    replace_chapter_name,
    replace_study_name,
    study_for_game,
    study_name_from_pgn,
)

PGN_A = """[Event "Ciudad"]
[White "Ana"]
[Black "Luis"]
[Result "*"]
[StudyName "Táctica \\"final\\""]
[ChapterName "Mate"]

{Nota común} 1. e4 e5 *
"""

PGN_B = """[Event "Ciudad"]
[White "Ana"]
[Black "Luis"]
[Result "*"]
[StudyName "Táctica \\"final\\""]
[FEN "8/8/8/4k3/8/8/4K3/8 w - - 0 1"]
[SetUp "1"]

{Nota común} *
"""

PGN_OTHER = """[Event "Otro"]
[White "X"]
[Black "Y"]
[Result "*"]
[StudyName "Táctica \\"final\\""]

{Otra nota} 1. d4 *
"""


def test_same_study_name_is_one_study_and_keeps_order():
    studies = group_study_chapters(
        [
            {
                "game_id": "b",
                "study_name": 'Táctica "final"',
                "chapter_name": None,
                "comment": "Nota común",
                "study_order": "20260101T000000000000:0001",
                "created_at": "2026-01-02",
            },
            {
                "game_id": "a",
                "study_name": 'Táctica "final"',
                "chapter_name": "Mate",
                "comment": "Nota común",
                "study_order": "20260101T000000000000:0000",
                "created_at": "2026-01-03",
            },
        ]
    )
    assert len(studies) == 1
    assert [row["game_id"] for row in studies[0]["chapters"]] == ["a", "b"]
    assert studies[0]["description"] == "Nota común"
    assert studies[0]["chapters"][0]["chapter_name"] == "Mate"
    found = study_for_game(studies, "b")
    assert found["index"] == 1


def test_different_comments_are_not_a_shared_description():
    studies = group_study_chapters(
        [
            {
                "game_id": "a",
                "study_name": "Uno",
                "comment": "Nota común",
                "study_order": "1",
            },
            {
                "game_id": "b",
                "study_name": "Uno",
                "comment": "Otra nota",
                "study_order": "2",
            },
        ]
    )
    assert studies[0]["description"] is None


def test_equal_titles_of_different_names_stay_apart():
    studies = group_study_chapters(
        [
            {"game_id": "a", "study_name": "Final", "comment": "", "study_order": "1"},
            {"game_id": "b", "study_name": "Final ", "comment": "", "study_order": "1"},
        ]
    )
    assert len(studies) == 1
    spaced = group_study_chapters(
        [
            {"game_id": "a", "study_name": "Final A", "comment": "x", "study_order": "1"},
            {"game_id": "b", "study_name": "Final B", "comment": "x", "study_order": "1"},
        ]
    )
    assert {row["study_name"] for row in spaced} == {"Final A", "Final B"}


def test_rename_chapter_rewrites_only_chapter_name():
    renamed = replace_chapter_name(PGN_A, 'Nuevo "capítulo"')
    assert '[ChapterName "Nuevo \\"capítulo\\""]' in renamed
    assert '[StudyName "Táctica \\"final\\""]' in renamed
    assert "{Nota común}" in renamed
    assert chapter_name_from_pgn(renamed) == 'Nuevo "capítulo"'
    inserted = replace_chapter_name(PGN_B, "Final")
    assert chapter_name_from_pgn(inserted) == "Final"
    assert "[FEN " in inserted


def test_rename_rewrites_only_study_name():
    renamed = replace_study_name(PGN_A, 'Nuevo "nombre"')
    assert '[StudyName "Nuevo \\"nombre\\""]' in renamed
    assert '[Event "Ciudad"]' in renamed
    assert '[White "Ana"]' in renamed
    assert '[Black "Luis"]' in renamed
    assert "[ChapterName" in renamed
    assert "{Nota común}" in renamed
    assert study_name_from_pgn(renamed) == 'Nuevo "nombre"'
    assert "[SetUp" not in renamed or "[FEN" in renamed


def test_identical_positions_stay_distinct_chapters():
    studies = group_study_chapters(
        [
            {
                "game_id": "one",
                "study_name": "Pos",
                "comment": "Igual",
                "study_order": "1",
            },
            {
                "game_id": "two",
                "study_name": "Pos",
                "comment": "Igual",
                "study_order": "2",
            },
        ]
    )
    assert [row["game_id"] for row in studies[0]["chapters"]] == ["one", "two"]


def test_header_roundtrip_from_sample_pgn():
    assert study_name_from_pgn(PGN_B) == 'Táctica "final"'
    assert "[FEN " in replace_study_name(PGN_B, "Pos")
    renamed_other = replace_study_name(PGN_OTHER, "Otro nombre")
    assert '[White "X"]' in renamed_other
    assert '[Event "Otro"]' in renamed_other
    assert "{Otra nota}" in renamed_other
