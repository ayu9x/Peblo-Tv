import asyncio

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.orm import sessionmaker

from app.models import Show


async def run():
    engine = create_async_engine("sqlite+aiosqlite:///./app.db")
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    
    async with async_session() as session:
        result = await session.execute(select(Show).where(Show.slug == 'bobat'))
        show = result.scalar_one_or_none()
        if show:
            print(f"Titan Show: ID={show.id}, Status={show.status}, Section={show.section}")
        else:
            print("Titan not found in DB")

asyncio.run(run())
