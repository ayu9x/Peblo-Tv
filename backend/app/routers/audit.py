import datetime
from typing import Any

from fastapi import APIRouter, Depends
from pydantic import BaseModel, ConfigDict
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import User, require_admin
from app.database import get_db
from app.models import AuditLog

router = APIRouter(prefix="/admin/audit-logs", tags=["Audit Logs"])

class AuditLogSchema(BaseModel):
    id: int
    entity_type: str
    entity_id: int
    action: str
    changed_by: str
    changed_at: datetime.datetime
    changes: Any | None = None
    
    model_config = ConfigDict(from_attributes=True)

@router.get("", response_model=list[AuditLogSchema])
async def get_audit_logs(
    limit: int = 100,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_admin)
):
    """Fetch the recent audit logs (admin only)."""
    result = await db.execute(
        select(AuditLog)
        .order_by(AuditLog.changed_at.desc())
        .limit(limit)
    )
    return result.scalars().all()
