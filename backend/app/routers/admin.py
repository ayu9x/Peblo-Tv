"""
Peblo TV Mini — Admin router.
Validation report and health endpoint.
"""
import time
from datetime import datetime, timedelta, timezone

import sqlalchemy.exc
from fastapi import APIRouter, Depends
from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import User, require_admin, require_editor
from app.database import get_db
from app.models import PublishRun, PublishStatus
from app.schemas import HealthResponse, ValidationReport
from app.services.validation import build_validation_report
from app.storage import storage

router = APIRouter(tags=["Admin"])

# Track server start time for uptime
_start_time = time.time()


@router.get("/admin/validation-report", response_model=ValidationReport)
async def get_validation_report(
    user: User = Depends(require_editor),
    db: AsyncSession = Depends(get_db),
):
    """
    Everything currently blocking publish, grouped so an editor
    can fix it without asking an engineer.

    Returns errors (blocking) and warnings (non-blocking) with
    human-readable messages and suggested actions.
    """
    return await build_validation_report(db)


@router.get("/health", response_model=HealthResponse)
async def health_check(db: AsyncSession = Depends(get_db)):
    """
    Health endpoint for monitoring.

    Checks:
      - Database connectivity
      - Storage accessibility
      - Last publish time and catalogue staleness

    Alert recommendation: catalogue staleness.
    If last successful publish >24h ago AND there are pending changes,
    something may be wrong with the publish pipeline. This catches:
      - Editors making changes but nobody publishing
      - Publish job silently failing
    This is more operationally useful than simple "is the server up" checks.
    """
    # Check DB
    db_status = "connected"
    try:
        await db.execute(text("SELECT 1"))
    except sqlalchemy.exc.SQLAlchemyError:
        db_status = "disconnected"

    # Check storage
    storage_status = "accessible"
    try:
        # Try a simple operation
        test_key = "_health_check_test"
        await storage.put(test_key, b"ok", "text/plain")
        await storage.delete(test_key)
    except (OSError, RuntimeError):
        storage_status = "inaccessible"

    # Check last publish
    last_publish_str = None
    catalogue_stale = False
    try:
        result = await db.execute(
            select(PublishRun)
            .where(PublishRun.status == PublishStatus.success)
            .order_by(PublishRun.finished_at.desc())
            .limit(1)
        )
        last_run = result.scalars().first()
        if last_run and last_run.finished_at:
            last_publish_str = last_run.finished_at.isoformat()
            # Alert if catalogue is >24h old
            if datetime.now(timezone.utc) - last_run.finished_at > timedelta(hours=24):
                catalogue_stale = True
    except sqlalchemy.exc.SQLAlchemyError:
        pass

    overall = "ok" if db_status == "connected" and storage_status == "accessible" else "degraded"

    return HealthResponse(
        status=overall,
        db=db_status,
        storage=storage_status,
        last_publish=last_publish_str,
        catalogue_stale=catalogue_stale,
        uptime_seconds=round(time.time() - _start_time, 1),
    )

from typing import Any

from pydantic import BaseModel


class AuditLogResponse(BaseModel):
    id: int
    entity_type: str
    entity_id: int
    action: str
    changed_by: str
    changed_at: datetime
    changes: Any

    class Config:
        from_attributes = True

@router.get("/admin/audit-logs", response_model=list[AuditLogResponse])
async def get_audit_logs(
    limit: int = 50,
    user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Get the recent audit logs (Admin only)."""
    from app.models import AuditLog
    result = await db.execute(
        select(AuditLog)
        .order_by(AuditLog.changed_at.desc())
        .limit(limit)
    )
    return result.scalars().all()
