"""MENT-FEAT-01: append human reviews of a mental evaluation.

Revision ID: 20261203_000001
Revises: 20261201_000001
Create Date: 2026-12-03
"""

from __future__ import annotations

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "20261203_000001"
down_revision: Union[str, None] = "20261201_000001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "module07_mental_reviews",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("game_id", sa.String(length=36), nullable=False),
        sa.Column("path_key", sa.String(length=64), nullable=False),
        sa.Column("ply", sa.Integer(), nullable=False),
        sa.Column("fen_before", sa.String(length=120), nullable=False),
        sa.Column("side_to_move", sa.String(length=8), nullable=False),
        sa.Column("target_move", sa.String(length=32), nullable=False),
        sa.Column("rules_version", sa.String(length=16), nullable=False),
        sa.Column("app_version", sa.String(length=64), nullable=False),
        sa.Column("blind_judgment", sa.String(length=16), nullable=False),
        sa.Column("blind_note", sa.Text(), nullable=False),
        sa.Column("human_candidates", sa.Text(), nullable=False),
        sa.Column("criticality_agreement", sa.String(length=16), nullable=False),
        sa.Column("candidate_agreement", sa.String(length=16), nullable=False),
        sa.Column("discrepancy_cause", sa.String(length=32), nullable=False),
        sa.Column("discrepancy_note", sa.Text(), nullable=False),
        sa.Column("phase", sa.String(length=16), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.CheckConstraint(
            "side_to_move IN ('white', 'black')",
            name="ck_module07_mental_reviews_side",
        ),
        sa.CheckConstraint(
            "blind_judgment IN ('quiet', 'pause', 'forced')",
            name="ck_module07_mental_reviews_judgment",
        ),
        sa.CheckConstraint(
            "phase IN ('blind', 'model')",
            name="ck_module07_mental_reviews_phase",
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["game_id"], ["coach_games.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_module07_mental_reviews_user_id",
        "module07_mental_reviews",
        ["user_id"],
    )
    op.create_index(
        "ix_module07_mental_reviews_game_id",
        "module07_mental_reviews",
        ["game_id"],
    )


def downgrade() -> None:
    op.drop_index("ix_module07_mental_reviews_game_id", table_name="module07_mental_reviews")
    op.drop_index("ix_module07_mental_reviews_user_id", table_name="module07_mental_reviews")
    op.drop_table("module07_mental_reviews")
