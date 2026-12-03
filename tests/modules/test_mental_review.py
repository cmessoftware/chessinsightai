"""MENT-FEAT-01 keeps a new human note without treating it as the model."""

from modules.module07.mental_review import normalize_mental_review


def _raw(**overrides):
    payload = {
        "path_key": "0.1",
        "ply": 2,
        "fen_before": "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
        "side_to_move": "white",
        "target_move": "e4",
        "rules_version": "v1",
        "app_version": "beta-abc",
        "blind_judgment": "pause",
        "blind_note": "Hay que calcular la respuesta en el centro.",
        "human_candidates": "e4, d4",
        "criticality_agreement": "",
        "candidate_agreement": "",
        "discrepancy_cause": "",
        "discrepancy_note": "",
    }
    payload.update(overrides)
    return payload


def test_blind_note_is_stored_before_comparing_the_model():
    row = normalize_mental_review(_raw())
    assert row["phase"] == "blind"
    assert row["blind_judgment"] == "pause"
    assert row["fen_before"].endswith("w KQkq - 0 1")


def test_disagreement_keeps_the_reason_and_does_not_replace_the_judgment():
    row = normalize_mental_review(
        _raw(
            criticality_agreement="disagree",
            discrepancy_cause="false_alarm",
            discrepancy_note="La pausa no corresponde a una posición tranquila.",
        )
    )
    assert row["phase"] == "model"
    assert row["blind_judgment"] == "pause"
    assert row["criticality_agreement"] == "disagree"
    assert row["discrepancy_cause"] == "false_alarm"


def test_disagreement_without_a_reason_is_rejected():
    try:
        normalize_mental_review(_raw(candidate_agreement="partial"))
    except ValueError as exc:
        assert "causa" in str(exc)
    else:
        raise AssertionError("expected a reason")
