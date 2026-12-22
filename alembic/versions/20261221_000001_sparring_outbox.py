"""SPAR-11: outbox transaccional para eventos de sparring.

Revision ID: 20261221_000001
Revises: 20261028_000001
Create Date: 2026-12-21
"""

from __future__ import annotations

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "20261221_000001"
down_revision: Union[str, None] = "20261028_000001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "outbox_events",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("event_type", sa.String(length=64), nullable=False),
        sa.Column("schema_version", sa.Integer(), nullable=False),
        sa.Column("actor_user_id", sa.Integer(), nullable=True),
        sa.Column("source_id", sa.String(length=64), nullable=False),
        sa.Column("dedup_key", sa.String(length=128), nullable=False),
        sa.Column("payload", sa.JSON(), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("published_at", sa.DateTime(), nullable=True),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("event_type", "dedup_key", name="uq_outbox_events_type_dedup"),
    )
    op.create_index(op.f("ix_outbox_events_event_type"), "outbox_events", ["event_type"])
    op.create_index(op.f("ix_outbox_events_actor_user_id"), "outbox_events", ["actor_user_id"])
    op.create_index(op.f("ix_outbox_events_source_id"), "outbox_events", ["source_id"])


def downgrade() -> None:
    op.drop_index(op.f("ix_outbox_events_source_id"), table_name="outbox_events")
    op.drop_index(op.f("ix_outbox_events_actor_user_id"), table_name="outbox_events")
    op.drop_index(op.f("ix_outbox_events_event_type"), table_name="outbox_events")
    op.drop_table("outbox_events")
