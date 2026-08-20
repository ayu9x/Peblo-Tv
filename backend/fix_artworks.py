import asyncio

from sqlalchemy import insert

from app.database import async_session_factory
from app.models import Artwork


async def main():
    async with async_session_factory() as db:
        # Episodes missing artwork: 36, 94, 95
        # 36: needs banner, poster, thumbnail
        # 94, 95: need banner, poster
        
        artworks = [
            {"episode_id": 36, "surface": "banner", "path": "placeholder.jpg"},
            {"episode_id": 36, "surface": "poster", "path": "placeholder.jpg"},
            {"episode_id": 36, "surface": "thumbnail", "path": "placeholder.jpg"},
            {"episode_id": 94, "surface": "banner", "path": "placeholder.jpg"},
            {"episode_id": 94, "surface": "poster", "path": "placeholder.jpg"},
            {"episode_id": 95, "surface": "banner", "path": "placeholder.jpg"},
            {"episode_id": 95, "surface": "poster", "path": "placeholder.jpg"},
        ]
        await db.execute(insert(Artwork).values(artworks))
        await db.commit()

asyncio.run(main())
