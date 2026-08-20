"""
Peblo TV Mini — Pydantic schemas for request/response validation.
All validation happens server-side — client-side validation is a UX convenience only.
"""
from datetime import datetime
from enum import Enum

from pydantic import BaseModel, Field, field_validator

# Allowed values from reference.json
ALLOWED_SECTIONS = ["featured", "series", "minisodes", "songs"]
ALLOWED_CATEGORIES = [
    "adventure", "folk", "friendship", "india", "language", "learning",
    "maths", "music", "nature", "reading", "science", "singalong",
    "stories", "travel", "values"
]
ALLOWED_LANGUAGES = ["en", "hi"]


# ---------- Enums ----------

class ContentStatus(str, Enum):
    draft = "draft"
    published = "published"


class ArtworkTypeEnum(str, Enum):
    poster = "poster"
    banner = "banner"
    thumbnail = "thumbnail"


class PublishStatusEnum(str, Enum):
    running = "running"
    success = "success"
    failed = "failed"


# ---------- Artwork ----------

class ArtworkResponse(BaseModel):
    id: int
    show_id: int
    episode_id: int | None = None
    artwork_type: str
    storage_path: str
    original_filename: str | None = None
    file_size_bytes: int
    width: int
    height: int
    content_type: str
    url: str | None = None
    created_at: datetime

    model_config = {"from_attributes": True}


# ---------- Episode ----------

class EpisodeCreate(BaseModel):
    show_id: int
    season_number: int
    episode_number: int = Field(ge=0)
    episode_title: str = Field(min_length=1, max_length=255)
    duration_seconds: int | None = Field(None, ge=0)
    language: str = Field(default="en")
    content_group: str = Field(min_length=1, max_length=255)
    status: ContentStatus = ContentStatus.draft

    @field_validator("language")
    @classmethod
    def validate_language(cls, v):
        if v not in ALLOWED_LANGUAGES:
            raise ValueError(f"Language must be one of: {', '.join(ALLOWED_LANGUAGES)}. Got: '{v}'")
        return v


class EpisodeUpdate(BaseModel):
    episode_number: int | None = Field(None, ge=0)
    episode_title: str | None = Field(None, min_length=1, max_length=255)
    duration_seconds: int | None = Field(None, ge=0)
    language: str | None = None
    content_group: str | None = Field(None, min_length=1, max_length=255)
    status: ContentStatus | None = None

    @field_validator("language")
    @classmethod
    def validate_language(cls, v):
        if v is not None and v not in ALLOWED_LANGUAGES:
            raise ValueError(f"Language must be one of: {', '.join(ALLOWED_LANGUAGES)}. Got: '{v}'")
        return v


class EpisodeResponse(BaseModel):
    id: int
    show_id: int
    season_id: int
    episode_number: int
    episode_title: str
    duration_seconds: int | None = None
    language: str
    content_group: str
    status: str
    artworks: list[ArtworkResponse] = []
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ---------- Season ----------

class SeasonCreate(BaseModel):
    show_id: int
    season_number: int = Field(ge=0)


class SeasonResponse(BaseModel):
    id: int
    show_id: int
    season_number: int
    episodes: list[EpisodeResponse] = []
    created_at: datetime

    model_config = {"from_attributes": True}


# ---------- Show ----------

class ShowCreate(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    slug: str = Field(min_length=1, max_length=255)
    synopsis: str | None = None
    section: str | None = None
    categories: list[str] = []
    status: ContentStatus = ContentStatus.draft

    @field_validator("section")
    @classmethod
    def validate_section(cls, v):
        if v is not None and v not in ALLOWED_SECTIONS:
            raise ValueError(
                f"Section must be one of: {', '.join(ALLOWED_SECTIONS)}. Got: '{v}'"
            )
        return v

    @field_validator("categories")
    @classmethod
    def validate_categories(cls, v):
        invalid = [c for c in v if c not in ALLOWED_CATEGORIES]
        if invalid:
            raise ValueError(
                f"Invalid categories: {', '.join(invalid)}. "
                f"Allowed: {', '.join(ALLOWED_CATEGORIES)}"
            )
        return v


class ShowUpdate(BaseModel):
    title: str | None = Field(None, min_length=1, max_length=255)
    slug: str | None = Field(None, min_length=1, max_length=255)
    synopsis: str | None = None
    section: str | None = None
    categories: list[str] | None = None
    status: ContentStatus | None = None

    @field_validator("section")
    @classmethod
    def validate_section(cls, v):
        if v is not None and v not in ALLOWED_SECTIONS:
            raise ValueError(
                f"Section must be one of: {', '.join(ALLOWED_SECTIONS)}. Got: '{v}'"
            )
        return v

    @field_validator("categories")
    @classmethod
    def validate_categories(cls, v):
        if v is not None:
            invalid = [c for c in v if c not in ALLOWED_CATEGORIES]
            if invalid:
                raise ValueError(
                    f"Invalid categories: {', '.join(invalid)}. "
                    f"Allowed: {', '.join(ALLOWED_CATEGORIES)}"
                )
        return v


class ShowResponse(BaseModel):
    id: int
    title: str
    slug: str
    synopsis: str | None = None
    section: str | None = None
    categories: list[str] = []
    status: str
    seasons: list[SeasonResponse] = []
    artworks: list[ArtworkResponse] = []
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class ShowListResponse(BaseModel):
    id: int
    title: str
    slug: str
    synopsis: str | None = None
    section: str | None = None
    categories: list[str] = []
    status: str
    episode_count: int | None = 0
    languages: list[str] | None = []
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ---------- Publish ----------

class PublishRunResponse(BaseModel):
    id: int
    triggered_by: str
    started_at: datetime
    finished_at: datetime | None = None
    status: str
    show_count: int | None = None
    episode_count: int | None = None
    catalogue_path: str | None = None
    catalogue_version: int | None = None
    error_message: str | None = None

    model_config = {"from_attributes": True}


# ---------- Validation Report ----------

class ValidationIssue(BaseModel):
    level: str  # "error" or "warning"
    show_title: str
    show_slug: str
    show_id: int
    episode_id: int | None = None
    episode_title: str | None = None
    message: str
    suggestion: str


class ValidationReport(BaseModel):
    is_publishable: bool
    blocking_count: int
    warning_count: int
    issues: list[ValidationIssue]


# ---------- Catalogue ----------

class CatalogueEpisode(BaseModel):
    episode_number: int
    episode_title: str
    duration_seconds: int
    languages: list[str]
    content_group: str
    is_trailer: bool = False
    artwork: dict = {}  # {poster: url, banner: url, thumbnail: url}


class CatalogueSeason(BaseModel):
    season_number: int
    episodes: list[CatalogueEpisode]


class CatalogueShow(BaseModel):
    title: str
    slug: str
    synopsis: str | None = None
    section: str
    categories: list[str]
    seasons: list[CatalogueSeason]
    artwork: dict = {}  # Show-level artwork
    created_at: str | None = None


class CatalogueSection(BaseModel):
    section: str
    shows: list[CatalogueShow]


class Catalogue(BaseModel):
    version: int
    published_at: str
    published_by: str
    sections: list[CatalogueSection]
    total_shows: int
    total_episodes: int


# ---------- Pagination ----------

class PaginatedResponse(BaseModel):
    items: list[ShowListResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# ---------- Health ----------

class HealthResponse(BaseModel):
    status: str
    db: str
    storage: str
    last_publish: str | None = None
    catalogue_stale: bool = False
    uptime_seconds: float
