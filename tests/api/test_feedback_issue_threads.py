"""FEAT-123 — list and comment on feedback issues via GitHub proxy."""

from __future__ import annotations

import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
SRC_API = ROOT / "src" / "api"
if str(SRC_API) not in sys.path:
    sys.path.insert(0, str(SRC_API))

from services.github_feedback import (  # noqa: E402
    build_comment_body,
    is_chessdash_feedback_issue,
    list_feedback_issues,
    parse_issue_username,
    post_feedback_issue_comment,
)


def test_parse_issue_username_reads_marker():
    body = "**Tipo:** Bug\n**Usuario:** ana\n\nDetalle."
    assert parse_issue_username(body) == "ana"
    assert parse_issue_username("sin marca") is None


def test_is_chessdash_feedback_issue():
    assert is_chessdash_feedback_issue({"number": 1, "body": "**Usuario:** luis\n"}) is True
    assert is_chessdash_feedback_issue({"number": 2, "body": "sin marca"}) is False
    assert is_chessdash_feedback_issue({"number": 3, "body": "**Usuario:** x\n", "pull_request": {}}) is False


def test_list_feedback_issues_includes_all_chessdash_reports():
    raw_page = [
        {"number": 1, "title": "[Bug] A", "state": "open", "body": "**Usuario:** ana\n", "created_at": "t", "updated_at": "t"},
        {"number": 2, "title": "PR", "state": "open", "body": "**Usuario:** ana\n", "pull_request": {}, "created_at": "t", "updated_at": "t"},
        {"number": 3, "title": "[Bug] B", "state": "closed", "body": "**Usuario:** luis\n", "created_at": "t", "updated_at": "t"},
    ]

    def fetcher(repo, token, page, per_page):
        return raw_page

    result = list_feedback_issues(repo="o/r", token="t", fetcher=fetcher)
    assert len(result["items"]) == 2
    assert {item["number"] for item in result["items"]} == {1, 3}
    assert result["items"][0]["reporter"] == "ana"

    mine = list_feedback_issues(repo="o/r", token="t", reporter="ANA", fetcher=fetcher)
    assert [item["number"] for item in mine["items"]] == [1]


def test_list_feedback_issues_mine_scans_later_pages():
    pages = {
        1: [
            {"number": 1, "title": "[Bug] A", "state": "open", "body": "**Usuario:** luis\n", "created_at": "t", "updated_at": "t"},
            {"number": 2, "title": "[Bug] B", "state": "open", "body": "**Usuario:** luis\n", "created_at": "t", "updated_at": "t"},
        ],
        2: [
            {"number": 4, "title": "[Bug] C", "state": "open", "body": "**Usuario:** ana\n", "created_at": "t", "updated_at": "t"},
        ],
    }
    seen = []

    def fetcher(repo, token, page, per_page):
        seen.append(page)
        return pages.get(page, [])

    result = list_feedback_issues(
        repo="o/r",
        token="t",
        per_page=2,
        reporter="ana",
        fetcher=fetcher,
    )
    assert seen == [1, 2]
    assert [item["number"] for item in result["items"]] == [4]
    assert result["has_more"] is False


def test_build_comment_body_includes_username():
    body = build_comment_body(username="ana", text="Gracias.")
    assert "**Usuario:** ana" in body
    assert "Gracias." in body


def test_post_feedback_issue_comment_uses_poster():
    sent = {}

    def poster(repo, token, number, payload):
        sent["payload"] = payload
        return {
            "id": 99,
            "body": payload["body"],
            "created_at": "2026-01-01T00:00:00Z",
            "user": {"login": "ana"},
        }

    out = post_feedback_issue_comment(
        repo="o/r",
        token="tok",
        number=5,
        username="ana",
        text="Seguimiento",
        poster=poster,
    )
    assert out["id"] == 99
    assert "**Usuario:** ana" in sent["payload"]["body"]