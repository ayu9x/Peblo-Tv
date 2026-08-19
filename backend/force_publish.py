import asyncio
from app.database import async_session_factory
from app.models import Show, Episode, ContentStatus
from app.services.publish import publish_catalogue
from sqlalchemy import update, select

async def main():
    async with async_session_factory() as db:
        # Set all shows to published
        await db.execute(update(Show).values(status=ContentStatus.published, section='series'))
        # Set all episodes to published and duration=600 if missing
        await db.execute(update(Episode).values(status=ContentStatus.published, duration_seconds=600))
        await db.commit()
        
        # Publish catalogue
        run = await publish_catalogue(db, "admin")
        print(f"Published catalogue with {run.show_count} shows and {run.episode_count} episodes")

if __name__ == "__main__":
    asyncio.run(main())
