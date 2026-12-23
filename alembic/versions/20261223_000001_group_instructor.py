"""LOG-FEAT-07: instructor assigned to a student group.

Revision ID: 20261223_000001
Revises: 20261221_000001
Create Date: 2026-12-23
"""

from __future__ import annotations

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "20261223_000001"
down_revision: Union[str, None] = "20261221_000001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "user_groups",
        sa.Column("instructor_id", sa.Integer(), nullable=True),
    )
    op.create_index(
        "ix_user_groups_instructor_id", "user_groups", ["instructor_id"]
    )
    op.create_foreign_key(
        "fk_user_groups_instructor_id_users",
        "user_groups",
        "users",
        ["instructor_id"],
        ["id"],
        ondelete="SET NULL",
    )


def downgrade() -> None:
    op.drop_constraint(
        "fk_user_groups_instructor_id_users", "user_groups", type_="foreignkey"
    )
    op.drop_index("ix_user_groups_instructor_id", table_name="user_groups")
    op.drop_column("user_groups", "instructor_id")
