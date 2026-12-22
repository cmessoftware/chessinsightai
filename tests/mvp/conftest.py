"""Los tests de sparring no esperan el tiempo de presentación real."""

from __future__ import annotations

import pytest


@pytest.fixture(autouse=True)
def _skip_sparring_display_sleep(monkeypatch, request):
    if request.node.name.startswith("test_display_delay"):
        return
    monkeypatch.setattr("modules.sparring.bot_turn._wait", lambda *_args, **_kwargs: None)
