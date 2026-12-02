"""PGM-FEAT-07: retries keep history and the best score."""

from modules.pgm.attempts import normalize_ply_scores, summarize_attempts


def test_best_score_survives_a_worse_retry():
    summary = summarize_attempts([80, 40, 91])
    assert summary == {"attempt_count": 3, "best_score": 91}


def test_empty_history():
    assert summarize_attempts([]) == {"attempt_count": 0, "best_score": None}


def test_ply_scores_drop_unknown_rows_and_keep_order():
    rows = normalize_ply_scores(
        [
            {"outcome": "exact", "hintsUsed": 2, "san": "Nf3"},
            {"outcome": "nope"},
            {"outcome": "revealed", "engineCpLoss": 30},
        ],
        plies=10,
    )
    assert [row["outcome"] for row in rows] == ["exact", "revealed"]
    assert rows[0]["hints_used"] == 2
    assert rows[1]["engine_cp_loss"] == 30.0
