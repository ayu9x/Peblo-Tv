"""
Peblo TV Mini — SQLAlchemy ORM models.

Schema: shows → seasons → episodes, artwork records, publish runs.
Indexes are justified in comments.
"""
import enum
from datetime import datetime, timezone

from sqlalchemy import (
    JSON,
    Column,
    DateTime,
    Enum,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import relationship

from app.database import Base


class ContentStatus(str, enum.Enum):
    draft = "draft"
    published = "published"


class ArtworkType(str, enum.Enum):
    poster = "poster"
    banner = "banner"
    thumbnail = "thumbnail"


class PublishStatus(str, enum.Enum):
    running = "running"
    success = "success"
    failed = "failed"


class Show(Base):
    __tablename__ = "shows"

    id = Column(Integer, primary_key=True, autoincrement=True)
    title = Column(String(255), nullable=False)
    # Slug is the URL-safe identifier — must be unique for lookups
    slug = Column(String(255), nullable=False, unique=True, index=True)
    synopsis = Column(Text, nullable=True)
    # Section can be null (e.g., Rhyme Rangers) — publish validation catches this
    section = Column(String(50), nullable=True)
    # Categories stored as JSON array — queried via contains for filtering
    categories = Column(JSON, nullable=False, default=list)
    status = Column(Enum(ContentStatus), nullable=False, default=ContentStatus.draft)
    created_at = Column(DateTime, nullable=False, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, nullable=False, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    # Relationships
    seasons = relationship("Season", back_populates="show", cascade="all, delete-orphan",
                           order_by="Season.season_number")
    episodes = relationship("Episode", back_populates="show", cascade="all, delete-orphan")
    artworks = relationship("Artwork", back_populates="show", cascade="all, delete-orphan",
                            foreign_keys="Artwork.show_id")

    # Index on status for filtering published shows during catalogue build
    __table_args__ = (
        Index("ix_shows_status", "status"),
        Index("ix_shows_section", "section"),
    )


class Season(Base):
    __tablename__ = "seasons"

    id = Column(Integer, primary_key=True, autoincrement=True)
    show_id = Column(Integer, ForeignKey("shows.id", ondelete="CASCADE"), nullable=False)
    season_number = Column(Integer, nullable=False)
    created_at = Column(DateTime, nullable=False, default=lambda: datetime.now(timezone.utc))

    # Relationships
    show = relationship("Show", back_populates="seasons")
    episodes = relationship("Episode", back_populates="season", cascade="all, delete-orphan",
                            order_by="Episode.episode_number")

    # A show can't have two Season 1s
    __table_args__ = (
        UniqueConstraint("show_id", "season_number", name="uq_season_show_number"),
    )


class Episode(Base):
    __tablename__ = "episodes"

    id = Column(Integer, primary_key=True, autoincrement=True)
    show_id = Column(Integer, ForeignKey("shows.id", ondelete="CASCADE"), nullable=False)
    season_id = Column(Integer, ForeignKey("seasons.id", ondelete="CASCADE"), nullable=False)
    episode_number = Column(Integer, nullable=False)
    episode_title = Column(String(255), nullable=False)
    # Duration can be null — but publish validation will block publishing without it
    duration_seconds = Column(Integer, nullable=True)
    language = Column(String(10), nullable=False, default="en")
    # Content group links language variants — (content_group, language) must be unique
    content_group = Column(String(255), nullable=False)
    status = Column(Enum(ContentStatus), nullable=False, default=ContentStatus.draft)
    created_at = Column(DateTime, nullable=False, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, nullable=False, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    # Relationships
    show = relationship("Show", back_populates="episodes")
    season = relationship("Season", back_populates="episodes")
    artworks = relationship("Artwork", back_populates="episode", cascade="all, delete-orphan",
                            foreign_keys="Artwork.episode_id")

    # Core constraint: no two episodes can claim the same content_group+language
    # This is how we enforce that there's only one Hindi version of a given episode
    __table_args__ = (
        UniqueConstraint("content_group", "language", name="uq_episode_content_group_language"),
        Index("ix_episodes_status", "status"),
        Index("ix_episodes_content_group", "content_group"),
        Index("ix_episodes_show_id", "show_id"),
    )


class Artwork(Base):
    __tablename__ = "artworks"

    id = Column(Integer, primary_key=True, autoincrement=True)
    # Artwork can be at show level or episode level
    show_id = Column(Integer, ForeignKey("shows.id", ondelete="CASCADE"), nullable=False)
    episode_id = Column(Integer, ForeignKey("episodes.id", ondelete="SET NULL"), nullable=True)
    artwork_type = Column(Enum(ArtworkType), nullable=False)
    storage_path = Column(String(500), nullable=False)
    original_filename = Column(String(255), nullable=True)
    file_size_bytes = Column(Integer, nullable=False)
    width = Column(Integer, nullable=False)
    height = Column(Integer, nullable=False)
    content_type = Column(String(50), nullable=False)
    created_at = Column(DateTime, nullable=False, default=lambda: datetime.now(timezone.utc))

    # Relationships
    show = relationship("Show", back_populates="artworks", foreign_keys=[show_id])
    episode = relationship("Episode", back_populates="artworks", foreign_keys=[episode_id])

    __table_args__ = (
        Index("ix_artworks_show_id", "show_id"),
        Index("ix_artworks_episode_id", "episode_id"),
    )


class PublishRun(Base):
    __tablename__ = "publish_runs"

    id = Column(Integer, primary_key=True, autoincrement=True)
    triggered_by = Column(String(50), nullable=False)  # "admin" or username
    started_at = Column(DateTime, nullable=False, default=lambda: datetime.now(timezone.utc))
    finished_at = Column(DateTime, nullable=True)
    status = Column(Enum(PublishStatus), nullable=False, default=PublishStatus.running)
    show_count = Column(Integer, nullable=True)
    episode_count = Column(Integer, nullable=True)
    catalogue_path = Column(String(500), nullable=True)
    catalogue_version = Column(Integer, nullable=True)
    error_message = Column(Text, nullable=True)

    __table_args__ = (
        Index("ix_publish_runs_status", "status"),
    )


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, autoincrement=True)
    entity_type = Column(String(50), nullable=False) # 'show', 'episode'
    entity_id = Column(Integer, nullable=False)
    action = Column(String(50), nullable=False) # 'CREATE', 'UPDATE', 'DELETE'
    changed_by = Column(String(50), nullable=False)
    changed_at = Column(DateTime, nullable=False, default=lambda: datetime.now(timezone.utc))
    changes = Column(JSONB, nullable=True) # Contains the diff or new state
