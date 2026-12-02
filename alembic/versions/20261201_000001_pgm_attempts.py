"""PGM-FEAT-07: store each play-as-GM attempt.

Revision ID: 20261201_000001
Revises: 20261116_000001
Create Date: 2026-12-01
"""

from __future__ import annotations

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "20261201_000001"
down_revision: Union[str, None] = "20261116_000001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "pgm_attempts",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("game_id", sa.String(length=36), nullable=False),
        sa.Column("gm_color", sa.String(length=8), nullable=False),
        sa.Column("score", sa.Integer(), nullable=False),
        sa.Column("average_cp_loss", sa.Float(), nullable=True),
        sa.Column("plies", sa.Integer(), nullable=False),
        sa.Column("ply_scores", sa.JSON(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.CheckConstraint("gm_color IN ('white', 'black')", name="ck_pgm_attempts_gm_color"),
        sa.CheckConstraint("score >= 0 AND score <= 100", name="ck_pgm_attempts_score"),
        sa.CheckConstraint("plies >= 1", name="ck_pgm_attempts_plies"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["game_id"], ["coach_games.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_pgm_attempts_user_id", "pgm_attempts", ["user_id"])
    op.create_index("ix_pgm_attempts_game_id", "pgm_attempts", ["game_id"])
    op.create_index(
        "ix_pgm_attempts_user_game_color",
        "pgm_attempts",
        ["user_id", "game_id", "gm_color", "created_at"],
    )


def downgrade() -> None:
    op.drop_index("ix_pgm_attempts_user_game_color", table_name="pgm_attempts")
    op.drop_index("ix_pgm_attempts_game_id", table_name="pgm_attempts")
    op.drop_index("ix_pgm_attempts_user_id", table_name="pgm_attempts")
    op.drop_table("pgm_attempts")
