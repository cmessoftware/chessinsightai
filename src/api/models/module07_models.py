"""PostgreSQL persistence for Coach (GC-2: ``coach_games`` → ``games``)."""

from __future__ import annotations

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from .database_models import Base, Games

DEFAULT_STOCKFISH_DEPTH = 12
DEFAULT_STOCKFISH_MULTIPV = 3

CLIENT_CLASSIFICATION_SOURCE = "client_wasm"
CLIENT_CLASSIFICATION_RULES_VERSION = 1


class Module07AnalysisJob(Base):
    __tablename__ = "module07_analysis_jobs"

    id = Column(String(36), primary_key=True)
    owner_user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    status = Column(String(32), nullable=False, default="pending", index=True)
    stockfish_depth = Column(Integer, nullable=False, default=DEFAULT_STOCKFISH_DEPTH)
    stockfish_multipv = Column(Integer, nullable=False, default=DEFAULT_STOCKFISH_MULTIPV)
    error_message = Column(Text, nullable=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    started_at = Column(DateTime, nullable=True)
    finished_at = Column(DateTime, nullable=True)

    games = relationship(
        "CoachGame",
        back_populates="analysis_job",
        cascade="all, delete-orphan",
    )


class CoachGame(Base):
    """Coach library row (GC-2): metadata + FK to master ``games`` for PGN/players."""

    __tablename__ = "coach_games"
    __table_args__ = (
        UniqueConstraint(
            "owner_user_id",
            "content_game_id",
            name="uq_coach_games_owner_content_id",
        ),
    )

    id = Column(String(36), primary_key=True)
    master_game_id = Column(
        String,
        ForeignKey("games.game_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    owner_user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    analysis_job_id = Column(
        String(36),
        ForeignKey("module07_analysis_jobs.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    content_game_id = Column(String(64), nullable=False, index=True)
    player_username = Column(String(255), nullable=True)
    player_color = Column(String(5), nullable=True)
    source = Column(String(32), nullable=False, default="pgn")
    corpus_type = Column(String(32), nullable=False, default="personal", index=True)
    speed_class = Column(String(32), nullable=False, default="unknown", index=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    last_imported_at = Column(DateTime, nullable=False, server_default=func.now())
    client_analyzed_at = Column(DateTime, nullable=True)
    client_analysis_ply_count = Column(Integer, nullable=False, default=0)
    manual_analysis = Column(Boolean, nullable=False, default=False, server_default="false")
    client_main_line_signature = Column(String(512), nullable=True)
    import_provenance = Column(JSON, nullable=True)

    master_game = relationship(
        Games,
        foreign_keys=[master_game_id],
        lazy="joined",
    )
    analysis_job = relationship("Module07AnalysisJob", back_populates="games")
    decision_points = relationship(
        "Module07DecisionPoint",
        back_populates="game",
        cascade="all, delete-orphan",
    )
    ply_annotations = relationship(
        "Module07PlyAnnotation",
        back_populates="game",
        cascade="all, delete-orphan",
    )
    statistics = relationship(
        "CoachGameStatistics",
        back_populates="coach_game",
        uselist=False,
        cascade="all, delete-orphan",
    )
    statistic_evals = relationship(
        "CoachGameStatisticEval",
        back_populates="coach_game",
        cascade="all, delete-orphan",
    )

    @property
    def pgn(self) -> str | None:
        return self.master_game.pgn if self.master_game else None

    @property
    def white_player(self) -> str:
        return (self.master_game.white_player if self.master_game else "") or ""

    @property
    def black_player(self) -> str:
        return (self.master_game.black_player if self.master_game else "") or ""

    @property
    def result(self) -> str | None:
        return self.master_game.result if self.master_game else None

    @property
    def time_control(self) -> str | None:
        if not self.master_game:
            return None
        return (self.master_game.time_control or "").strip() or None

    @property
    def white_elo(self) -> str | None:
        if not self.master_game:
            return None
        return (self.master_game.white_elo or "").strip() or None

    @property
    def black_elo(self) -> str | None:
        if not self.master_game:
            return None
        return (self.master_game.black_elo or "").strip() or None

    @property
    def eco(self) -> str | None:
        if not self.master_game:
            return None
        return (self.master_game.eco or "").strip() or None

    @property
    def opening(self) -> str | None:
        if not self.master_game:
            return None
        return (self.master_game.opening or "").strip() or None

    @property
    def date_played(self) -> str | None:
        if not self.master_game:
            return None
        return (self.master_game.date_played or "").strip() or None

    @property
    def catalog_source(self) -> str | None:
        """Master ``games.source`` when set; else Coach import ``source``."""
        if self.master_game and (self.master_game.source or "").strip():
            return (self.master_game.source or "").strip()
        return (self.source or "").strip() or None


# Backward-compatible alias (API package name module07 until GC-4).
Module07Game = CoachGame


class CoachGameStatistics(Base):
    """EST-FEAT-01: one chess_statistics summary per Coach game. PGN stays on ``games``."""

    __tablename__ = "coach_game_statistics"

    coach_game_id = Column(
        String(36),
        ForeignKey("coach_games.id", ondelete="CASCADE"),
        primary_key=True,
    )
    master_game_id = Column(
        String,
        ForeignKey("games.game_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    player_username = Column(String(255), nullable=True)
    player_color = Column(String(5), nullable=True)
    opponent = Column(String(255), nullable=True)
    speed_class = Column(String(32), nullable=True)
    initial_rating = Column(Integer, nullable=True)
    rating_change = Column(Integer, nullable=True)
    final_rating = Column(Integer, nullable=True)
    inaccuracies = Column(Integer, nullable=True)
    mistakes = Column(Integer, nullable=True)
    blunders = Column(Integer, nullable=True)
    average_cp_loss = Column(Float, nullable=True)
    accuracy = Column(Float, nullable=True)
    opening_accuracy = Column(Float, nullable=True)
    middlegame_accuracy = Column(Float, nullable=True)
    endgame_accuracy = Column(Float, nullable=True)
    evaluation_source = Column(String(64), nullable=True)
    stockfish_version = Column(String(64), nullable=True)
    stockfish_depth = Column(Integer, nullable=True)
    analyzed_at = Column(DateTime(timezone=True), nullable=True)

    coach_game = relationship("CoachGame", back_populates="statistics")


class CoachGameStatisticEval(Base):
    """EST-FEAT-01: one evaluated ply of a Coach game."""

    __tablename__ = "coach_game_statistic_evals"
    __table_args__ = (
        CheckConstraint(
            "played_by IS NULL OR played_by IN ('white', 'black')",
            name="ck_coach_game_statistic_evals_played_by",
        ),
    )

    coach_game_id = Column(
        String(36),
        ForeignKey("coach_games.id", ondelete="CASCADE"),
        primary_key=True,
    )
    ply = Column(Integer, primary_key=True)
    fen = Column(String(120), nullable=True)
    move_uci = Column(String(16), nullable=True)
    move_san = Column(String(32), nullable=True)
    evaluation_before_cp = Column(Integer, nullable=True)
    evaluation_after_cp = Column(Integer, nullable=True)
    best_move = Column(String(16), nullable=True)
    cp_loss = Column(Integer, nullable=True)
    win_probability_before = Column(Float, nullable=True)
    win_probability_after = Column(Float, nullable=True)
    move_accuracy = Column(Float, nullable=True)
    judgment = Column(String(32), nullable=True)
    phase = Column(String(32), nullable=True)
    played_by = Column(String(5), nullable=True)

    coach_game = relationship("CoachGame", back_populates="statistic_evals")


class Module07DecisionPoint(Base):
    __tablename__ = "module07_decision_points"
    __table_args__ = (
        UniqueConstraint("game_id", "ply", name="uq_module07_decision_game_ply"),
    )

    id = Column(String(36), primary_key=True)
    game_id = Column(
        String(36),
        ForeignKey("coach_games.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    ply = Column(Integer, nullable=False)
    fen_before = Column(String(120), nullable=False)
    criticality = Column(Float, nullable=True)
    review_pack = Column(JSON, nullable=False)
    mental_model = Column(JSON, nullable=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())

    game = relationship("CoachGame", back_populates="decision_points")


class Module07PlyAnnotation(Base):
    __tablename__ = "module07_ply_annotations"
    __table_args__ = (
        UniqueConstraint(
            "game_id", "path_key", name="uq_module07_ply_ann_game_path"
        ),
    )

    id = Column(String(36), primary_key=True)
    game_id = Column(
        String(36),
        ForeignKey("coach_games.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    path_key = Column(String(64), nullable=False)
    ply = Column(Integer, nullable=False)
    fen_before = Column(String(120), nullable=False)
    played_uci = Column(String(12), nullable=True)
    main_line_signature = Column(String(512), nullable=False)
    rules_version = Column(Integer, nullable=False, default=CLIENT_CLASSIFICATION_RULES_VERSION)
    stockfish_depth = Column(Integer, nullable=False, default=DEFAULT_STOCKFISH_DEPTH)
    stockfish_multipv = Column(Integer, nullable=False, default=DEFAULT_STOCKFISH_MULTIPV)
    source = Column(String(32), nullable=False, default=CLIENT_CLASSIFICATION_SOURCE)
    payload = Column(JSON, nullable=False)
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())

    game = relationship("CoachGame", back_populates="ply_annotations")


class PgmAttempt(Base):
    """PGM-FEAT-07: one finished playthrough. Retries append; they do not replace."""

    __tablename__ = "pgm_attempts"
    __table_args__ = (
        CheckConstraint("gm_color IN ('white', 'black')", name="ck_pgm_attempts_gm_color"),
        CheckConstraint("score >= 0 AND score <= 100", name="ck_pgm_attempts_score"),
        CheckConstraint("plies >= 1", name="ck_pgm_attempts_plies"),
    )

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    game_id = Column(
        String(36),
        ForeignKey("coach_games.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    gm_color = Column(String(8), nullable=False)
    score = Column(Integer, nullable=False)
    average_cp_loss = Column(Float, nullable=True)
    plies = Column(Integer, nullable=False)
    ply_scores = Column(JSON, nullable=False)
    created_at = Column(DateTime, nullable=False, server_default=func.now())


class Module07MentalReview(Base):
    """MENT-FEAT-01: one human note about a decision. A later note does not delete the first."""

    __tablename__ = "module07_mental_reviews"
    __table_args__ = (
        CheckConstraint(
            "side_to_move IN ('white', 'black')",
            name="ck_module07_mental_reviews_side",
        ),
        CheckConstraint(
            "blind_judgment IN ('quiet', 'pause', 'forced')",
            name="ck_module07_mental_reviews_judgment",
        ),
        CheckConstraint(
            "phase IN ('blind', 'model')",
            name="ck_module07_mental_reviews_phase",
        ),
    )

    id = Column(String(36), primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    game_id = Column(
        String(36),
        ForeignKey("coach_games.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    path_key = Column(String(64), nullable=False)
    ply = Column(Integer, nullable=False)
    fen_before = Column(String(120), nullable=False)
    side_to_move = Column(String(8), nullable=False)
    target_move = Column(String(32), nullable=False, default="")
    rules_version = Column(String(16), nullable=False)
    app_version = Column(String(64), nullable=False, default="")
    blind_judgment = Column(String(16), nullable=False)
    blind_note = Column(Text, nullable=False)
    human_candidates = Column(Text, nullable=False, default="")
    criticality_agreement = Column(String(16), nullable=False, default="")
    candidate_agreement = Column(String(16), nullable=False, default="")
    discrepancy_cause = Column(String(32), nullable=False, default="")
    discrepancy_note = Column(Text, nullable=False, default="")
    phase = Column(String(16), nullable=False)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
