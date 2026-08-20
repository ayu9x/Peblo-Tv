"""
Peblo TV Mini — Pydantic schemas for request/response validation.
All validation happens server-side — client-side validation is a UX convenience only.
"""
from pydantic import BaseModel, Field, field_validator
from typing import Optional, List
from datetime import datetime
from enum import Enum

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
    episode_id: Optional[int] = None
    artwork_type: str
    storage_path: str
    original_filename: Optional[str] = None
    file_size_bytes: int
    width: int
    height: int
    content_type: str
    url: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


# ---------- Episode ----------

class EpisodeCreate(BaseModel):
    show_id: int
    season_number: int
    episode_number: int = Field(ge=0)
    episode_title: str = Field(min_length=1, max_length=255)
    duration_seconds: Optional[int] = Field(None, ge=0)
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
    episode_number: Optional[int] = Field(None, ge=0)
    episode_title: Optional[str] = Field(None, min_length=1, max_length=255)
    duration_seconds: Optional[int] = Field(None, ge=0)
    language: Optional[str] = None
    content_group: Optional[str] = Field(None, min_length=1, max_length=255)
    status: Optional[ContentStatus] = None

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
    duration_seconds: Optional[int] = None
    language: str
    content_group: str
    status: str
    artworks: List[ArtworkResponse] = []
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
    episodes: List[EpisodeResponse] = []
    created_at: datetime

    model_config = {"from_attributes": True}


# ---------- Show ----------

class ShowCreate(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    slug: str = Field(min_length=1, max_length=255)
    synopsis: Optional[str] = None
    section: Optional[str] = None
    categories: List[str] = []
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
    title: Optional[str] = Field(None, min_length=1, max_length=255)
    slug: Optional[str] = Field(None, min_length=1, max_length=255)
    synopsis: Optional[str] = None
    section: Optional[str] = None
    categories: Optional[List[str]] = None
    status: Optional[ContentStatus] = None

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
    synopsis: Optional[str] = None
    section: Optional[str] = None
    categories: List[str] = []
    status: str
    seasons: List[SeasonResponse] = []
    artworks: List[ArtworkResponse] = []
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class ShowListResponse(BaseModel):
    id: int
    title: str
    slug: str
    synopsis: Optional[str] = None
    section: Optional[str] = None
    categories: List[str] = []
    status: str
    episode_count: Optional[int] = 0
    languages: Optional[List[str]] = []
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ---------- Publish ----------

class PublishRunResponse(BaseModel):
    id: int
    triggered_by: str
    started_at: datetime
    finished_at: Optional[datetime] = None
    status: str
    show_count: Optional[int] = None
    episode_count: Optional[int] = None
    catalogue_path: Optional[str] = None
    catalogue_version: Optional[int] = None
    error_message: Optional[str] = None

    model_config = {"from_attributes": True}


# ---------- Validation Report ----------

class ValidationIssue(BaseModel):
    level: str  # "error" or "warning"
    show_title: str
    show_slug: str
    show_id: int
    episode_id: Optional[int] = None
    episode_title: Optional[str] = None
    message: str
    suggestion: str


class ValidationReport(BaseModel):
    is_publishable: bool
    blocking_count: int
    warning_count: int
    issues: List[ValidationIssue]


# ---------- Catalogue ----------

class CatalogueEpisode(BaseModel):
    episode_number: int
    episode_title: str
    duration_seconds: int
    languages: List[str]
    content_group: str
    is_trailer: bool = False
    artwork: dict = {}  # {poster: url, banner: url, thumbnail: url}


class CatalogueSeason(BaseModel):
    season_number: int
    episodes: List[CatalogueEpisode]


class CatalogueShow(BaseModel):
    title: str
    slug: str
    synopsis: Optional[str] = None
    section: str
    categories: List[str]
    seasons: List[CatalogueSeason]
    artwork: dict = {}  # Show-level artwork
    created_at: Optional[str] = None


class CatalogueSection(BaseModel):
    section: str
    shows: List[CatalogueShow]


class Catalogue(BaseModel):
    version: int
    published_at: str
    published_by: str
    sections: List[CatalogueSection]
    total_shows: int
    total_episodes: int


# ---------- Pagination ----------

class PaginatedResponse(BaseModel):
    items: List[ShowListResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# ---------- Health ----------

class HealthResponse(BaseModel):
    status: str
    db: str
    storage: str
    last_publish: Optional[str] = None
    catalogue_stale: bool = False
    uptime_seconds: float
