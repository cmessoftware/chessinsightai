"""A database outage must not look like a wrong password."""

import asyncio
import sys
from pathlib import Path

from sqlalchemy.exc import OperationalError

ROOT = Path(__file__).resolve().parents[2]
SRC_API = ROOT / "src" / "api"
if str(SRC_API) not in sys.path:
    sys.path.insert(0, str(SRC_API))

from services.auth_service import AuthService, AuthUnavailableError  # noqa: E402


class _DownDatabase:
    def query(self, *_args, **_kwargs):
        raise OperationalError("SELECT", {}, Exception("db down"))

    def rollback(self):
        return None


def test_database_outage_does_not_fall_back_to_legacy_login():
    service = AuthService()

    async def attempt():
        await service.authenticate_user("admin", "admin123", _DownDatabase())

    try:
        asyncio.run(attempt())
    except AuthUnavailableError:
        return
    raise AssertionError("database outage was treated as a credential check")
