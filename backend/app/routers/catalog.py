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


@router.post("/admin/catalog/publish/dry-run")
async def publish_dry_run(
    user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """
    Generate a dry-run diff of the catalogue.
    Returns unified diff text.
    """
    from app.services.publish import build_catalogue_json
    import difflib

    # Build new catalogue JSON
    new_json_bytes, _, _ = await build_catalogue_json(db, triggered_by=user.role, version=0)
    new_json_str = new_json_bytes.decode("utf-8")
    new_lines = new_json_str.splitlines()

    # Fetch current catalogue JSON
    current_key = f"catalogue/{settings.CATALOGUE_FILENAME}"
    old_data = await storage.get(current_key)
    if old_data:
        old_json_str = old_data.decode("utf-8")
        old_lines = old_json_str.splitlines()
    else:
        old_lines = []

    # Compute diff
    diff = list(difflib.unified_diff(
        old_lines, new_lines,
        fromfile='Current Catalogue',
        tofile='Pending Catalogue',
        lineterm=''
    ))

    diff_text = '\n'.join(diff)
    return {"diff": diff_text}

@router.post("/admin/catalog/publish/{run_id}/rollback", response_model=PublishRunResponse)
async def rollback_publish(
    run_id: int,
    user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """
    Rollback to a specific publish run version.
    """
    # Verify run exists and was successful
    result = await db.execute(select(PublishRun).where(PublishRun.id == run_id))
    target_run = result.scalar_one_or_none()
    
    if not target_run or target_run.status != PublishStatus.success:
        raise HTTPException(status_code=400, detail="Invalid run ID or run was not successful.")

    # Read the versioned catalogue
    versioned_key = f"catalogue/catalogue_v{run_id}.json"
    old_data = await storage.get(versioned_key)
    if not old_data:
        raise HTTPException(status_code=404, detail="Versioned catalogue file not found in storage.")

    # Create new run for the rollback
    from datetime import datetime
    new_run = PublishRun(
        triggered_by=user.role,
        started_at=datetime.utcnow(),
        status=PublishStatus.running,
    )
    db.add(new_run)
    await db.flush()

    try:
        # Atomic update
        current_key = f"catalogue/{settings.CATALOGUE_FILENAME}"
        await storage.put(current_key, old_data, "application/json")
        
        # We also need to save it as the new versioned key
        new_versioned_key = f"catalogue/catalogue_v{new_run.id}.json"
        await storage.put(new_versioned_key, old_data, "application/json")

        new_run.status = PublishStatus.success
        new_run.finished_at = datetime.utcnow()
        new_run.show_count = target_run.show_count
        new_run.episode_count = target_run.episode_count
        new_run.catalogue_path = current_key
        new_run.catalogue_version = new_run.id
        new_run.error_message = f"Rolled back to run {run_id}"
        await db.commit()
        return new_run
    except Exception as e:
        new_run.status = PublishStatus.failed
        new_run.finished_at = datetime.utcnow()
        new_run.error_message = str(e)
        await db.commit()
        raise HTTPException(status_code=500, detail="Rollback failed.")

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
):
    """
    Server-side search across the published catalogue.
    
    Reads the current published catalogue JSON and filters it in-memory.
    This guarantees that search results are perfectly consistent with the 
    published state (Viewer UI will never see a 'Show Not Found' error for a search result).
    """
    current_key = f"catalogue/{settings.CATALOGUE_FILENAME}"
    data = await storage.get(current_key)
    if not data:
        return {
            "sections": [],
            "total_shows": 0,
            "total_episodes": 0,
            "filters": {"q": q, "category": category, "language": language, "section": section}
        }

    catalogue = json.loads(data.decode("utf-8"))
    
    filtered_sections = []
    total_shows = 0
    total_episodes = 0
    
    q_lower = q.lower() if q else None
    category_lower = category.lower() if category else None
    
    for sec in catalogue.get("sections", []):
        if section and sec["section"] != section:
            continue
            
        filtered_shows = []
        for show in sec.get("shows", []):
            # Category match
            if category_lower:
                if not any(category_lower in c.lower() for c in show.get("categories", [])):
                    continue
                    
            # Q match (Show Title, Episode Title, Category)
            if q_lower:
                title_match = q_lower in show["title"].lower()
                cat_match = any(q_lower in c.lower() for c in show.get("categories", []))
                
                ep_match = False
                for season in show.get("seasons", []):
                    for ep in season.get("episodes", []):
                        if q_lower in ep["episode_title"].lower():
                            ep_match = True
                            break
                    if ep_match:
                        break
                        
                if not (title_match or cat_match or ep_match):
                    continue
            
            # Language filter
            filtered_seasons = []
            for season in show.get("seasons", []):
                filtered_episodes = []
                for ep in season.get("episodes", []):
                    if language and language not in ep.get("languages", []):
                        continue
                    filtered_episodes.append(ep)
                    
                if filtered_episodes:
                    # copy season and replace episodes
                    new_season = dict(season)
                    new_season["episodes"] = filtered_episodes
                    filtered_seasons.append(new_season)
            
            # If a language filter was applied and no episodes matched, skip the show
            if language and not filtered_seasons:
                continue
                
            # Copy show and replace seasons
            new_show = dict(show)
            new_show["seasons"] = filtered_seasons
            filtered_shows.append(new_show)
            total_shows += 1
            for s in filtered_seasons:
                total_episodes += len(s["episodes"])
                
        if filtered_shows:
            new_sec = dict(sec)
            new_sec["shows"] = filtered_shows
            filtered_sections.append(new_sec)

    return {
        "sections": filtered_sections,
        "total_shows": total_shows,
        "total_episodes": total_episodes,
        "filters": {
            "q": q,
            "category": category,
            "language": language,
            "section": section,
        }
    }

