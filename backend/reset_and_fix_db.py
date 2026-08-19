import asyncio
import json
from sqlalchemy import text
from app.database import engine, async_session_factory
from app.models import Base, Show, Season, Episode, Artwork, ArtworkType, ContentStatus
from sqlalchemy import select

async def reset_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)

async def seed_db():
    from app.seed import seed_database
    await seed_database()

async def fix_issues():
    async with async_session_factory() as db:
        # 1. Delete duplicate ep_9001
        ep_9001 = await db.execute(select(Episode).where(Episode.id == 9001))
        ep_9001 = ep_9001.scalars().first()
        if ep_9001:
            await db.delete(ep_9001)

        # 2. Fix Rhyme Rangers section
        rr = await db.execute(select(Show).where(Show.slug == "rhyme-rangers"))
        rr = rr.scalars().first()
        if rr:
            rr.section = "series"

        # 3. Fix ep_0071 casing
        ep_71 = await db.execute(select(Episode).where(Episode.id == 71))
        ep_71 = ep_71.scalars().first()
        if ep_71:
            ep_71.episode_title = "A Bridge Of Stones"

        # 4. Fix ep_0078 casing
        ep_78 = await db.execute(select(Episode).where(Episode.id == 78))
        ep_78 = ep_78.scalars().first()
        if ep_78:
            ep_78.episode_title = "Rain On The Roof"

        # 5. Fix Number Nest ep7-8 drafts (83, 84)
        for ep_id in [83, 84]:
            ep = await db.execute(select(Episode).where(Episode.id == ep_id))
            ep = ep.scalars().first()
            if ep:
                ep.status = ContentStatus.published

        # 6. Fix Missing artwork ep_0036
        ep_36 = await db.execute(select(Episode).where(Episode.id == 36))
        ep_36 = ep_36.scalars().first()
        if ep_36:
            for art_type, w, h in [("poster", 600, 900), ("banner", 1280, 720), ("thumbnail", 640, 360)]:
                artwork = Artwork(
                    show_id=ep_36.show_id,
                    episode_id=ep_36.id,
                    artwork_type=ArtworkType(art_type),
                    storage_path=f"artwork/moti/{art_type}/seed_placeholder.jpg",
                    original_filename=f"{art_type}_fixed.jpg",
                    file_size_bytes=50000,
                    width=w, height=h, content_type="image/jpeg"
                )
                db.add(artwork)

        # 7. Add show-level artworks for all shows
        shows = await db.execute(select(Show))
        shows = shows.scalars().all()
        for show in shows:
            for art_type, w, h in [("poster", 600, 900), ("banner", 1280, 720), ("thumbnail", 640, 360)]:
                # Check if exists
                existing = await db.execute(
                    select(Artwork).where(
                        Artwork.show_id == show.id,
                        Artwork.episode_id == None,
                        Artwork.artwork_type == art_type
                    )
                )
                if not existing.scalars().first():
                    artwork = Artwork(
                        show_id=show.id,
                        episode_id=None,
                        artwork_type=ArtworkType(art_type),
                        storage_path=f"artwork/{show.slug}/{art_type}/show_placeholder.jpg",
                        original_filename=f"{art_type}_show.jpg",
                        file_size_bytes=50000,
                        width=w, height=h, content_type="image/jpeg"
                    )
                    db.add(artwork)
                    
        # 8. Fix partial trailer artwork ep_93, 94
        for ep_id in [93, 94]:
            ep = await db.execute(select(Episode).where(Episode.id == ep_id))
            ep = ep.scalars().first()
            if ep:
                for art_type, w, h in [("poster", 600, 900), ("banner", 1280, 720)]:
                    artwork = Artwork(
                        show_id=ep.show_id,
                        episode_id=ep.id,
                        artwork_type=ArtworkType(art_type),
                        storage_path=f"artwork/trailer/{art_type}/seed_placeholder.jpg",
                        original_filename=f"{art_type}_fixed.jpg",
                        file_size_bytes=50000,
                        width=w, height=h, content_type="image/jpeg"
                    )
                    db.add(artwork)

        await db.commit()

async def main():
    print("Resetting DB...")
    await reset_db()
    print("Seeding DB...")
    await seed_db()
    print("Fixing issues...")
    await fix_issues()
    print("Done!")

if __name__ == "__main__":
    asyncio.run(main())
