"""
Peblo TV Mini — Shows CRUD router.
All endpoints require at least editor role (enforced, not declared).
"""
from fastapi import BackgroundTasks, APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_
from sqlalchemy.orm import selectinload
from typing import Optional, List
from app.database import get_db
from app.auth import require_editor, User
from app.models import Show, Season, Episode, Artwork, ContentStatus
from app.services.publish import trigger_auto_publish
from app.schemas import (
    ShowCreate, ShowUpdate, ShowResponse, ShowListResponse,
    PaginatedResponse, SeasonResponse, SeasonCreate
)

router = APIRouter(prefix="/admin/shows", tags=["Shows"])


@router.get("", response_model=PaginatedResponse)
async def list_shows(
    q: Optional[str] = Query(None, description="Search by title"),
    section: Optional[str] = Query(None, description="Filter by section"),
    status_filter: Optional[str] = Query(None, alias="status", description="Filter by status"),
    language: Optional[str] = Query(None, description="Filter by language"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    user: User = Depends(require_editor),
    db: AsyncSession = Depends(get_db),
):
    """List shows with search, filters, and pagination."""
    query = select(Show)

    # Apply filters
    if q:
        query = query.where(Show.title.ilike(f"%{q}%"))
    if section:
        query = query.where(Show.section == section)
    if status_filter:
        query = query.where(Show.status == status_filter)

    # Language filter: find shows that have episodes in this language
    if language:
        query = query.where(
            Show.id.in_(
                select(Episode.show_id)
                .where(Episode.language == language)
                .distinct()
            )
        )

    # Count total
    count_query = select(func.count()).select_from(query.subquery())
    total = (await db.execute(count_query)).scalar()

    # Paginate
    query = query.order_by(Show.title).offset((page - 1) * page_size).limit(page_size)
    result = await db.execute(query)
    shows = result.scalars().all()

    # Enrich with episode counts and languages
    items = []
    for show in shows:
        # Get episode count
        ep_count_result = await db.execute(
            select(func.count(Episode.id)).where(Episode.show_id == show.id)
        )
        ep_count = ep_count_result.scalar()

        # Get distinct languages
        lang_result = await db.execute(
            select(Episode.language)
            .where(Episode.show_id == show.id)
            .distinct()
        )
        languages = [row[0] for row in lang_result.all()]

        items.append(ShowListResponse(
            id=show.id,
            title=show.title,
            slug=show.slug,
            synopsis=show.synopsis,
            section=show.section,
            categories=show.categories or [],
            status=show.status.value if isinstance(show.status, ContentStatus) else show.status,
            episode_count=ep_count,
            languages=languages,
            created_at=show.created_at,
            updated_at=show.updated_at,
        ))

    return PaginatedResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=(total + page_size - 1) // page_size if total > 0 else 0,
    )


@router.get("/{show_id}", response_model=ShowResponse)
async def get_show(
    show_id: int,
    user: User = Depends(require_editor),
    db: AsyncSession = Depends(get_db),
):
    """Get a show with all its seasons, episodes, and artwork."""
    result = await db.execute(
        select(Show)
        .where(Show.id == show_id)
        .options(
            selectinload(Show.seasons)
            .selectinload(Season.episodes)
            .selectinload(Episode.artworks),
            selectinload(Show.artworks),
        )
    )
    show = result.scalars().first()
    if not show:
        raise HTTPException(status_code=404, detail=f"Show with ID {show_id} not found.")
    return show


from app.services.audit import log_audit

@router.post("", response_model=ShowResponse, status_code=status.HTTP_201_CREATED)
async def create_show(
    data: ShowCreate,
    background_tasks: BackgroundTasks,
    user: User = Depends(require_editor),
    db: AsyncSession = Depends(get_db),
):
    """Create a new show."""
    # Check slug uniqueness
    existing = await db.execute(select(Show).where(Show.slug == data.slug))
    if existing.scalars().first():
        raise HTTPException(
            status_code=409,
            detail=f"A show with slug '{data.slug}' already exists."
        )

    show = Show(
        title=data.title,
        slug=data.slug,
        synopsis=data.synopsis,
        section=data.section,
        categories=data.categories,
        status=data.status,
    )
    db.add(show)
    await db.flush()
    
    await log_audit(db, "show", show.id, "CREATE", user.role, None, data.model_dump())

    # Reload with relationships
    result = await db.execute(
        select(Show)
        .where(Show.id == show.id)
        .options(
            selectinload(Show.seasons),
            selectinload(Show.artworks),
        )
    )
    return result.scalars().first()


@router.put("/{show_id}", response_model=ShowResponse)
async def update_show(
    show_id: int,
    data: ShowUpdate,
    background_tasks: BackgroundTasks,
    user: User = Depends(require_editor),
    db: AsyncSession = Depends(get_db),
):
    """Update a show."""
    result = await db.execute(
        select(Show)
        .where(Show.id == show_id)
        .options(
            selectinload(Show.seasons)
            .selectinload(Season.episodes)
            .selectinload(Episode.artworks),
            selectinload(Show.artworks),
        )
    )
    show = result.scalars().first()
    if not show:
        raise HTTPException(status_code=404, detail=f"Show with ID {show_id} not found.")

    old_state = {c.name: getattr(show, c.name) for c in show.__table__.columns}

    # Apply updates
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(show, field, value)

    await db.flush()
    
    # We should serialize enums for JSON
    new_state = {c.name: getattr(show, c.name) for c in show.__table__.columns}
    def _clean_enums(d):
        return {k: v.value if hasattr(v, 'value') else v for k, v in d.items()}
    
    await log_audit(db, "show", show.id, "UPDATE", user.role, _clean_enums(old_state), _clean_enums(new_state))
    return show


@router.delete("/{show_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_show(
    show_id: int,
    background_tasks: BackgroundTasks,
    user: User = Depends(require_editor),
    db: AsyncSession = Depends(get_db),
):
    """Delete a show and all its data."""
    result = await db.execute(select(Show).where(Show.id == show_id))
    show = result.scalars().first()
    if not show:
        raise HTTPException(status_code=404, detail=f"Show with ID {show_id} not found.")

    old_state = {c.name: getattr(show, c.name) for c in show.__table__.columns}
    def _clean_enums(d):
        return {k: v.value if hasattr(v, 'value') else v for k, v in d.items()}

    await db.delete(show)
    await db.flush()
    
    await log_audit(db, "show", show_id, "DELETE", user.role, _clean_enums(old_state), None)

# ---------- Seasons ----------

@router.post("/{show_id}/seasons", response_model=SeasonResponse, status_code=status.HTTP_201_CREATED)
async def create_season(
    show_id: int,
    data: SeasonCreate,
    background_tasks: BackgroundTasks,
    user: User = Depends(require_editor),
    db: AsyncSession = Depends(get_db),
):
    """Create a new season for a show."""
    # Verify show exists
    show_result = await db.execute(select(Show).where(Show.id == show_id))
    show = show_result.scalars().first()
    if not show:
        raise HTTPException(status_code=404, detail=f"Show with ID {show_id} not found.")

    # Check uniqueness
    existing = await db.execute(
        select(Season)
        .where(Season.show_id == show_id, Season.season_number == data.season_number)
    )
    if existing.scalars().first():
        raise HTTPException(
            status_code=409,
            detail=f"Season {data.season_number} already exists for this show."
        )

    season = Season(show_id=show_id, season_number=data.season_number)
    db.add(season)
    await db.flush()

    result = await db.execute(
        select(Season)
        .where(Season.id == season.id)
        .options(selectinload(Season.episodes))
    )
    return result.scalars().first()
