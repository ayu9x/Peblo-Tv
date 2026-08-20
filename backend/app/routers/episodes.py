"""
Peblo TV Mini — Episodes CRUD router.
"""
from fastapi import BackgroundTasks, APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload
from typing import Optional, List
from app.database import get_db
from app.auth import require_editor, User
from app.models import Show, Season, Episode, Artwork, ContentStatus, ArtworkType
from app.services.publish import trigger_auto_publish
from app.schemas import EpisodeCreate, EpisodeUpdate, EpisodeResponse

router = APIRouter(prefix="/admin/episodes", tags=["Episodes"])


@router.get("", response_model=List[EpisodeResponse])
async def list_episodes(
    show_id: Optional[int] = Query(None),
    season_id: Optional[int] = Query(None),
    status_filter: Optional[str] = Query(None, alias="status"),
    language: Optional[str] = Query(None),
    q: Optional[str] = Query(None, description="Search by episode title"),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    user: User = Depends(require_editor),
    db: AsyncSession = Depends(get_db),
):
    """List episodes with filters."""
    query = select(Episode).options(selectinload(Episode.artworks))

    if show_id:
        query = query.where(Episode.show_id == show_id)
    if season_id:
        query = query.where(Episode.season_id == season_id)
    if status_filter:
        query = query.where(Episode.status == status_filter)
    if language:
        query = query.where(Episode.language == language)
    if q:
        query = query.where(Episode.episode_title.ilike(f"%{q}%"))

    query = query.order_by(Episode.episode_number).offset((page - 1) * page_size).limit(page_size)
    result = await db.execute(query)
    return result.scalars().all()


@router.get("/{episode_id}", response_model=EpisodeResponse)
async def get_episode(
    episode_id: int,
    user: User = Depends(require_editor),
    db: AsyncSession = Depends(get_db),
):
    """Get an episode by ID."""
    result = await db.execute(
        select(Episode)
        .where(Episode.id == episode_id)
        .options(selectinload(Episode.artworks))
    )
    episode = result.scalars().first()
    if not episode:
        raise HTTPException(status_code=404, detail=f"Episode with ID {episode_id} not found.")
    return episode


from app.services.audit import log_audit

@router.post("", response_model=EpisodeResponse, status_code=status.HTTP_201_CREATED)
async def create_episode(
    data: EpisodeCreate,
    background_tasks: BackgroundTasks,
    user: User = Depends(require_editor),
    db: AsyncSession = Depends(get_db),
):
    """
    Create a new episode.
    Validates:
      - Show exists
      - Season exists (or creates it)
      - (content_group, language) is unique
      - Can't be published without artwork and duration
    """
    # Verify show exists
    show_result = await db.execute(select(Show).where(Show.id == data.show_id))
    show = show_result.scalars().first()
    if not show:
        raise HTTPException(status_code=404, detail=f"Show with ID {data.show_id} not found.")

    # Find or create season
    season_result = await db.execute(
        select(Season).where(
            Season.show_id == data.show_id,
            Season.season_number == data.season_number
        )
    )
    season = season_result.scalars().first()
    if not season:
        season = Season(show_id=data.show_id, season_number=data.season_number)
        db.add(season)
        await db.flush()

    # Check (content_group, language) uniqueness
    existing = await db.execute(
        select(Episode).where(
            Episode.content_group == data.content_group,
            Episode.language == data.language
        )
    )
    if existing.scalars().first():
        raise HTTPException(
            status_code=409,
            detail=f"An episode already exists for content group '{data.content_group}' "
                   f"in language '{data.language}'. Each content group can only have "
                   f"one episode per language."
        )

    # Validate: can't be published without duration
    if data.status == ContentStatus.published and not data.duration_seconds:
        raise HTTPException(
            status_code=422,
            detail="An episode can't be published without a duration. "
                   "Please set the duration first."
        )

    episode = Episode(
        show_id=data.show_id,
        season_id=season.id,
        episode_number=data.episode_number,
        episode_title=data.episode_title,
        duration_seconds=data.duration_seconds,
        language=data.language,
        content_group=data.content_group,
        status=data.status,
    )
    db.add(episode)
    await db.flush()
    
    await log_audit(db, "episode", episode.id, "CREATE", user.role, None, data.model_dump())

    result = await db.execute(
        select(Episode)
        .where(Episode.id == episode.id)
        .options(selectinload(Episode.artworks))
    )
    return result.scalars().first()


@router.put("/{episode_id}", response_model=EpisodeResponse)
async def update_episode(
    episode_id: int,
    data: EpisodeUpdate,
    background_tasks: BackgroundTasks,
    user: User = Depends(require_editor),
    db: AsyncSession = Depends(get_db),
):
    """Update an episode."""
    result = await db.execute(
        select(Episode)
        .where(Episode.id == episode_id)
        .options(selectinload(Episode.artworks))
    )
    episode = result.scalars().first()
    if not episode:
        raise HTTPException(status_code=404, detail=f"Episode with ID {episode_id} not found.")

    old_state = {c.name: getattr(episode, c.name) for c in episode.__table__.columns}

    update_data = data.model_dump(exclude_unset=True)

    # Check (content_group, language) uniqueness if either is changing
    new_cg = update_data.get("content_group", episode.content_group)
    new_lang = update_data.get("language", episode.language)
    if new_cg != episode.content_group or new_lang != episode.language:
        existing = await db.execute(
            select(Episode).where(
                Episode.content_group == new_cg,
                Episode.language == new_lang,
                Episode.id != episode_id
            )
        )
        if existing.scalars().first():
            raise HTTPException(
                status_code=409,
                detail=f"An episode already exists for content group '{new_cg}' "
                       f"in language '{new_lang}'."
            )

    # Validate: can't be published without duration and artwork
    new_status = update_data.get("status")
    if new_status == "published" or new_status == ContentStatus.published:
        duration = update_data.get("duration_seconds", episode.duration_seconds)
        if not duration:
            raise HTTPException(
                status_code=422,
                detail="An episode can't be published without a duration. "
                       "Please set the duration first."
            )
        # Check artwork
        artwork_types = {
            a.artwork_type.value if isinstance(a.artwork_type, ArtworkType) else a.artwork_type
            for a in episode.artworks
        }
        missing = {"poster", "banner", "thumbnail"} - artwork_types
        if missing:
            raise HTTPException(
                status_code=422,
                detail=f"An episode can't be published without artwork. "
                       f"Missing: {', '.join(sorted(missing))}. "
                       f"Please upload the required artwork first."
            )

    for field, value in update_data.items():
        setattr(episode, field, value)

    await db.flush()
    
    new_state = {c.name: getattr(episode, c.name) for c in episode.__table__.columns}
    def _clean_enums(d):
        return {k: v.value if hasattr(v, 'value') else v for k, v in d.items()}
    await log_audit(db, "episode", episode.id, "UPDATE", user.role, _clean_enums(old_state), _clean_enums(new_state))
    return episode


@router.delete("/{episode_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_episode(
    episode_id: int,
    background_tasks: BackgroundTasks,
    user: User = Depends(require_editor),
    db: AsyncSession = Depends(get_db),
):
    """Delete an episode."""
    result = await db.execute(select(Episode).where(Episode.id == episode_id))
    episode = result.scalars().first()
    if not episode:
        raise HTTPException(status_code=404, detail=f"Episode with ID {episode_id} not found.")

    old_state = {c.name: getattr(episode, c.name) for c in episode.__table__.columns}
    def _clean_enums(d):
        return {k: v.value if hasattr(v, 'value') else v for k, v in d.items()}

    await db.delete(episode)
    await db.flush()
    await log_audit(db, "episode", episode_id, "DELETE", user.role, _clean_enums(old_state), None)
