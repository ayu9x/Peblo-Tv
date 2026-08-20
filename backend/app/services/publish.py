"""
Peblo TV Mini — Publish service.

Builds the catalogue JSON from the database and writes it atomically.

Atomic publishing strategy:
  1. Create a new PublishRun record (status=running)
  2. Build the catalogue JSON in memory
  3. Write to a temp file (catalogue_v{run_id}_tmp.json)
  4. Atomically rename temp → catalogue_v{run_id}.json
  5. Atomically rename/update catalogue_current.json symlink
  6. Update PublishRun to status=success

If the process dies at any point:
  - Steps 1-2: PublishRun stays as "running" — detectable on health check
  - Step 3: Temp file is orphaned (harmless), old catalogue persists
  - Step 4-5: Atomic rename means readers see either old or new, never partial
"""
from collections import defaultdict
from datetime import datetime, timezone

import sqlalchemy.exc
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.config import settings
from app.models import (
    ArtworkType,
    ContentStatus,
    Episode,
    PublishRun,
    PublishStatus,
    Season,
    Show,
)
from app.schemas import (
    ALLOWED_SECTIONS,
    Catalogue,
    CatalogueEpisode,
    CatalogueSeason,
    CatalogueSection,
    CatalogueShow,
)
from app.storage import storage

# Section ordering — deterministic per reference.json
SECTION_ORDER = {s: i for i, s in enumerate(ALLOWED_SECTIONS)}


async def build_catalogue_json(db: AsyncSession, triggered_by: str, version: int = 0) -> tuple[bytes, int, int]:
    # 2. Load all published shows with their data
    result = await db.execute(
        select(Show)
        .where(Show.status == ContentStatus.published)
        .where(Show.section.isnot(None))
        .options(
            selectinload(Show.seasons)
            .selectinload(Season.episodes)
            .selectinload(Episode.artworks),
            selectinload(Show.artworks),
        )
        .order_by(Show.title)
    )
    shows = result.scalars().unique().all()

    # 3. Build catalogue structure
    sections_map = defaultdict(list)
    total_episodes = 0

    for show in shows:
        show_artwork = _get_artwork_urls(
            [a for a in show.artworks if a.episode_id is None]
        )

        catalogue_seasons = []
        for season in sorted(show.seasons, key=lambda s: s.season_number):
            # Get published episodes for this season
            published_eps = [
                ep for ep in season.episodes
                if ep.status == ContentStatus.published
            ]

            if not published_eps:
                continue

            # Group by content_group to collapse language variants
            groups = defaultdict(list)
            for ep in published_eps:
                groups[ep.content_group].append(ep)

            catalogue_episodes = []
            for content_group, variants in sorted(
                groups.items(),
                key=lambda x: x[1][0].episode_number
            ):
                # Take the first variant as the canonical entry
                canonical = variants[0]
                languages = sorted({v.language for v in variants})

                # Collect artwork from all variants (prefer first)
                all_artworks = []
                for v in variants:
                    all_artworks.extend(v.artworks)
                ep_artwork = _get_artwork_urls(all_artworks)

                catalogue_episodes.append(CatalogueEpisode(
                    episode_number=canonical.episode_number,
                    episode_title=canonical.episode_title,
                    duration_seconds=canonical.duration_seconds or 0,
                    languages=languages,
                    content_group=content_group,
                    is_trailer=season.season_number == 0,
                    artwork=ep_artwork,
                ))
                total_episodes += 1

            if catalogue_episodes:
                catalogue_seasons.append(CatalogueSeason(
                    season_number=season.season_number,
                    episodes=catalogue_episodes,
                ))

        if catalogue_seasons:
            catalogue_show = CatalogueShow(
                title=show.title,
                slug=show.slug,
                synopsis=show.synopsis,
                section=show.section,
                categories=show.categories or [],
                seasons=catalogue_seasons,
                artwork=show_artwork,
                created_at=show.created_at.isoformat() if show.created_at else None,
            )
            sections_map[show.section].append(catalogue_show)

    # Build final catalogue with deterministic section ordering
    catalogue_sections = []
    for section in sorted(sections_map.keys(), key=lambda s: SECTION_ORDER.get(s, 999)):
        shows_in_section = sorted(sections_map[section], key=lambda s: s.title)
        catalogue_sections.append(CatalogueSection(
            section=section,
            shows=shows_in_section,
        ))

    total_shows = sum(len(s.shows) for s in catalogue_sections)
    
    catalogue = Catalogue(
        version=version,
        published_at=datetime.now(timezone.utc).isoformat(),
        published_by=triggered_by,
        sections=catalogue_sections,
        total_shows=total_shows,
        total_episodes=total_episodes,
    )

    # 4. Serialize to JSON
    catalogue_json = catalogue.model_dump_json(
        indent=2
    ).encode("utf-8")
    
    return catalogue_json, total_shows, total_episodes

async def publish_catalogue(db: AsyncSession, triggered_by: str) -> PublishRun:
    """
    Build and atomically publish the catalogue.

    Returns the PublishRun record.
    Raises exceptions on failure (caller handles HTTP response).
    """
    # 1. Create publish run record
    run = PublishRun(
        triggered_by=triggered_by,
        started_at=datetime.now(timezone.utc),
        status=PublishStatus.running,
    )
    db.add(run)
    await db.flush()  # Get the run ID

    try:
        catalogue_json, total_shows, total_episodes = await build_catalogue_json(db, triggered_by, run.id)

        # 5. Atomic write: temp file → rename
        versioned_key = f"catalogue/catalogue_v{run.id}.json"
        current_key = f"catalogue/{settings.CATALOGUE_FILENAME}"

        # Write the versioned file
        await storage.put(versioned_key, catalogue_json, "application/json")

        # Atomically update the "current" pointer
        # For local storage: we write to temp then rename (atomic on POSIX)
        # For R2: we overwrite the current key (S3 PUT is atomic per-key)
        await storage.put(current_key, catalogue_json, "application/json")

        # 6. Update run record
        run.status = PublishStatus.success
        run.finished_at = datetime.now(timezone.utc)
        run.show_count = total_shows
        run.episode_count = total_episodes
        run.catalogue_path = current_key
        run.catalogue_version = run.id

        await db.flush()
        return run

    except (ValueError, RuntimeError, TypeError, OSError, sqlalchemy.exc.SQLAlchemyError) as e:
        # Record the failure
        run.status = PublishStatus.failed
        run.finished_at = datetime.now(timezone.utc)
        run.error_message = str(e)
        await db.flush()
        raise


def _get_artwork_urls(artworks: list) -> dict:
    """Convert artwork records to a {type: url} dict."""
    result = {}
    for art in artworks:
        art_type = art.artwork_type.value if isinstance(art.artwork_type, ArtworkType) else art.artwork_type
        if art_type not in result:
            result[art_type] = storage.get_url(art.storage_path)
    return result

async def trigger_auto_publish():
    """Background task to automatically publish catalog after mutations."""
    from app.database import async_session_factory
    async with async_session_factory() as session:
        await publish_catalogue(session, "auto-sync")
