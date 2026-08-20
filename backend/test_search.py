import asyncio

from app.database import async_session
from app.routers.catalog import search_catalogue


async def main():
    async with async_session() as db:
        res = await search_catalogue(q=None, category=None, language="hi", section=None, db=db)
        print("Total shows found:", res["total_shows"])
        print("Total episodes found:", res["total_episodes"])

asyncio.run(main())
