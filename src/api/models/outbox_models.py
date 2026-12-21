"""Outbox transaccional compartido. SPAR-11 publica los eventos de sparring."""

from __future__ import annotations

from sqlalchemy import Column, DateTime, Integer, JSON, String, UniqueConstraint
from sqlalchemy.sql import func

from .database_models import Base


class OutboxEvent(Base):
    __tablename__ = "outbox_events"
    __table_args__ = (
        UniqueConstraint("event_type", "dedup_key", name="uq_outbox_events_type_dedup"),
    )

    id = Column(String(36), primary_key=True)
    event_type = Column(String(64), nullable=False, index=True)
    schema_version = Column(Integer, nullable=False, default=1)
    actor_user_id = Column(Integer, nullable=True, index=True)
    source_id = Column(String(64), nullable=False, index=True)
    dedup_key = Column(String(128), nullable=False)
    payload = Column(JSON, nullable=False)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    published_at = Column(DateTime, nullable=True)
