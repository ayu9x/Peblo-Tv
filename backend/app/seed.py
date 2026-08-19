"""
Peblo TV Mini — Seed script.

Reads seed_shows.json and populates the database with the 95 episodes.
Handles:
  - De-duplicating shows by slug
  - Creating seasons from unique (show, season_number) pairs
  - Creating episodes with all fields
  - Storing as-is — validation report will surface the deliberate imperfections
"""
import json
import asyncio
import os
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database import async_session_factory, engine
from app.models import Show, Season, Episode, Artwork, ArtworkType, ContentStatus, Base


async def seed_database():
    """Seed the database from seed_shows.json."""

    # Find seed file
    seed_path = None
    for path in [
        "/app/seed_shows.json",
        os.path.join(os.path.dirname(os.path.dirname(__file__)), "seed_shows.json"),
        "seed_shows.json",
    ]:
        if os.path.exists(path):
            seed_path = path
            break

    if not seed_path:
        print("WARNING: seed_shows.json not found — skipping seed")
        return

    with open(seed_path, "r") as f:
        episodes_data = json.load(f)

    print(f"Seeding {len(episodes_data)} episode records...")

    async with async_session_factory() as db:
        # Check if already seeded
        existing = await db.execute(select(Show).limit(1))
        if existing.scalars().first():
            print("Database already seeded — skipping")
            return

        # Track created shows and seasons
        shows_by_slug = {}
        seasons_by_key = {}

        for ep_data in episodes_data:
            slug = ep_data["slug"]

            # Create or get show
            if slug not in shows_by_slug:
                show = Show(
                    title=ep_data["show_title"],
                    slug=slug,
                    synopsis=ep_data.get("synopsis"),
                    section=ep_data.get("section"),  # May be null — validation catches it
                    categories=ep_data.get("categories", []),
                    status=ContentStatus(ep_data.get("status", "draft")),
                )
                db.add(show)
                await db.flush()
                shows_by_slug[slug] = show
                print(f"  Created show: {show.title} (section={show.section})")
            else:
                show = shows_by_slug[slug]
                # Update show status if any episode is published
                if ep_data.get("status") == "published":
                    show.status = ContentStatus.published

            # Create or get season
            season_key = (show.id, ep_data["season_number"])
            if season_key not in seasons_by_key:
                season = Season(
                    show_id=show.id,
                    season_number=ep_data["season_number"],
                )
                db.add(season)
                await db.flush()
                seasons_by_key[season_key] = season
            else:
                season = seasons_by_key[season_key]

            # Create episode
            # Handle potential duplicate (content_group, language)
            existing_ep = await db.execute(
                select(Episode).where(
                    Episode.content_group == ep_data["content_group"],
                    Episode.language == ep_data["language"],
                )
            )
            if existing_ep.scalars().first():
                print(f"  WARNING: Duplicate (content_group={ep_data['content_group']}, "
                      f"language={ep_data['language']}) for {ep_data['episode_id']} — "
                      f"storing with modified content_group")
                # Store with a modified content_group to avoid DB constraint violation
                # The validation report will flag this
                ep_data["content_group"] = f"{ep_data['content_group']}-dup-{ep_data['episode_id']}"

            episode = Episode(
                show_id=show.id,
                season_id=season.id,
                episode_number=ep_data["episode_number"],
                episode_title=ep_data["episode_title"],
                duration_seconds=ep_data.get("duration_seconds"),
                language=ep_data["language"],
                content_group=ep_data["content_group"],
                status=ContentStatus(ep_data.get("status", "draft")),
            )
            db.add(episode)
            await db.flush()

            # Create artwork records based on artwork_available
            for art_type in ep_data.get("artwork_available", []):
                if art_type in ("poster", "banner", "thumbnail"):
                    # Create a placeholder artwork record
                    # In real usage, actual files would be uploaded
                    artwork = Artwork(
                        show_id=show.id,
                        episode_id=episode.id,
                        artwork_type=ArtworkType(art_type),
                        storage_path=f"artwork/{slug}/{art_type}/seed_placeholder.jpg",
                        original_filename=f"{art_type}_seed.jpg",
                        file_size_bytes=50000,  # Placeholder
                        width={"poster": 600, "banner": 1280, "thumbnail": 640}[art_type],
                        height={"poster": 900, "banner": 720, "thumbnail": 360}[art_type],
                        content_type="image/jpeg",
                    )
                    db.add(artwork)

        await db.commit()
        print(f"Seeded {len(shows_by_slug)} shows, {len(seasons_by_key)} seasons, "
              f"{len(episodes_data)} episodes")


async def create_tables():
    """Create all tables if they don't exist."""
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)


if __name__ == "__main__":
    asyncio.run(create_tables())
    asyncio.run(seed_database())
