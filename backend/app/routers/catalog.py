"""
Peblo TV Mini — Catalogue router.

Three endpoints:
  - POST /admin/catalog/publish — admin only, builds and atomically publishes
  - GET /catalog — public, serves the published catalogue
  - GET /catalog/search — public, server-side search with composable filters
"""
from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, or_, func
from sqlalchemy.orm import selectinload
from typing import Optional, List
import json
from app.database import get_db
from app.auth import require_admin, require_editor, User
from app.models import Show, Season, Episode, Artwork, ContentStatus, PublishRun, PublishStatus
from app.schemas import PublishRunResponse, ALLOWED_SECTIONS
from app.services.publish import publish_catalogue
from app.services.validation import build_validation_report
from app.storage import storage
from app.config import settings

router = APIRouter(tags=["Catalogue"])


@router.post("/admin/catalog/publish", response_model=PublishRunResponse)
async def publish(
    user: User = Depends(require_admin),  # Admin only — actually enforced
    db: AsyncSession = Depends(get_db),
):
    """
    Build and publish the catalogue.

    Admin-only. The publish is:
      - Atomic: readers never see a half-written catalogue
      - Recorded: who, when, counts, outcome
      - Idempotent: safe to run multiple times
      - Validated: checks for blocking issues first

    Content group variants collapse into one entry with a languages list.
    """
    # First, check for blocking issues
    report = await build_validation_report(db)
    if not report.is_publishable:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={
                "error": "Cannot publish",
                "message": f"There are {report.blocking_count} blocking issue(s) that "
                           f"must be fixed before publishing.",
                "issues": [issue.model_dump() for issue in report.issues if issue.level == "error"],
            }
        )

    # Run the publish
    try:
        run = await publish_catalogue(db, triggered_by="admin")
        return run
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail={
                "error": "Publish failed",
                "message": f"An error occurred during publishing: {str(e)}. "
                           f"The previous catalogue (if any) is still intact.",
            }
        )


@router.get("/admin/catalog/runs", response_model=List[PublishRunResponse])
async def list_publish_runs(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    user: User = Depends(require_editor),
    db: AsyncSession = Depends(get_db),
):
    """List publish run history."""
    result = await db.execute(
        select(PublishRun)
        .order_by(PublishRun.started_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    return result.scalars().all()


@router.get("/catalog")
async def get_catalogue():
    """
    Serve the current published catalogue.

    This is what the viewer UI reads — no auth required.
    The viewer NEVER calls admin endpoints.
    """
    current_key = f"catalogue/{settings.CATALOGUE_FILENAME}"

    data = await storage.get(current_key)
    if not data:
        raise HTTPException(
            status_code=404,
            detail="No catalogue has been published yet. An admin needs to publish first."
        )

    catalogue = json.loads(data.decode("utf-8"))
    return JSONResponse(
        content=catalogue,
        headers={
            "Cache-Control": "no-cache, no-store, must-revalidate",
            "Content-Type": "application/json",
        }
    )


@router.get("/catalog/search")
async def search_catalogue(
    q: Optional[str] = Query(None, description="Search show title, episode title, or category"),
    category: Optional[str] = Query(None, description="Filter by category"),
    language: Optional[str] = Query(None, description="Filter by language"),
    section: Optional[str] = Query(None, description="Filter by section"),
    db: AsyncSession = Depends(get_db),
):
    """
    Server-side search across the catalogue.

    `q` matches show title AND episode title AND category.
    All filters compose with AND.

    Implementation: PostgreSQL ILIKE for text matching.
    At ~10K shows, consider adding GIN trigram indexes.
    Beyond that, move to full-text search (tsvector) or Elasticsearch.
    """
    # Build base query — only published shows with sections
    show_query = (
        select(Show)
        .where(Show.status == ContentStatus.published)
        .where(Show.section.isnot(None))
        .options(
            selectinload(Show.seasons)
            .selectinload(Season.episodes)
            .selectinload(Episode.artworks),
            selectinload(Show.artworks),
        )
    )

    # Section filter
    if section:
        show_query = show_query.where(Show.section == section)

    # Text search — q matches show title, episode title, or category
    if q:
        # Find show IDs that match via title
        title_match = Show.title.ilike(f"%{q}%")

        # Find show IDs that have matching episodes
        ep_subquery = (
            select(Episode.show_id)
            .where(Episode.episode_title.ilike(f"%{q}%"))
            .distinct()
        )

        # Find shows with matching categories (JSON contains)
        # Using cast to text for ILIKE on JSON array
        from sqlalchemy import cast, Text
        cat_match = cast(Show.categories, Text).ilike(f"%{q}%")

        show_query = show_query.where(
            or_(
                title_match,
                Show.id.in_(ep_subquery),
                cat_match,
            )
        )

    # Category filter
    if category:
        from sqlalchemy import cast, Text
        show_query = show_query.where(
            cast(Show.categories, Text).ilike(f"%{category}%")
        )

    # Execute
    result = await db.execute(show_query.order_by(Show.title))
    shows = result.scalars().unique().all()

    # Language filter — applied at episode level during response building
    # Build response in catalogue format
    from app.services.publish import _get_artwork_urls
    from collections import defaultdict

    sections_map = defaultdict(list)
    total_episodes = 0

    for show in shows:
        show_artwork = _get_artwork_urls(
            [a for a in show.artworks if a.episode_id is None]
        )
        catalogue_seasons = []
        for season in sorted(show.seasons, key=lambda s: s.season_number):
            published_eps = [
                ep for ep in season.episodes
                if ep.status == ContentStatus.published
            ]

            if language:
                published_eps = [ep for ep in published_eps if ep.language == language]

            if not published_eps:
                continue

            groups = defaultdict(list)
            for ep in published_eps:
                groups[ep.content_group].append(ep)

            catalogue_episodes = []
            for content_group, variants in sorted(groups.items(), key=lambda x: x[1][0].episode_number):
                canonical = variants[0]
                languages = sorted(set(v.language for v in variants))

                all_artworks = []
                for v in variants:
                    all_artworks.extend(v.artworks)
                ep_artwork = _get_artwork_urls(all_artworks)

                catalogue_episodes.append({
                    "episode_number": canonical.episode_number,
                    "episode_title": canonical.episode_title,
                    "duration_seconds": canonical.duration_seconds or 0,
                    "languages": languages,
                    "content_group": content_group,
                    "is_trailer": season.season_number == 0,
                    "artwork": ep_artwork,
                })
                total_episodes += 1

            if catalogue_episodes:
                catalogue_seasons.append({
                    "season_number": season.season_number,
                    "episodes": catalogue_episodes,
                })

        if catalogue_seasons:
            sections_map[show.section].append({
                "title": show.title,
                "slug": show.slug,
                "synopsis": show.synopsis,
                "section": show.section,
                "categories": show.categories or [],
                "seasons": catalogue_seasons,
                "artwork": show_artwork,
            })

    # Build response
    section_order = {s: i for i, s in enumerate(ALLOWED_SECTIONS)}
    sections = []
    for sec in sorted(sections_map.keys(), key=lambda s: section_order.get(s, 999)):
        sections.append({
            "section": sec,
            "shows": sorted(sections_map[sec], key=lambda s: s["title"]),
        })

    return {
        "sections": sections,
        "total_shows": sum(len(s["shows"]) for s in sections),
        "total_episodes": total_episodes,
        "filters": {
            "q": q,
            "category": category,
            "language": language,
            "section": section,
        }
    }

