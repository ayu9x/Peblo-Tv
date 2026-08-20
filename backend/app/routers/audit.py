from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database import get_db
from app.auth import User, require_admin
from app.models import AuditLog
from typing import List
from pydantic import BaseModel, ConfigDict
import datetime
from typing import Optional, Any

router = APIRouter(prefix="/admin/audit-logs", tags=["Audit Logs"])

class AuditLogSchema(BaseModel):
    id: int
    entity_type: str
    entity_id: int
    action: str
    changed_by: str
    changed_at: datetime.datetime
    changes: Optional[Any] = None
    
    model_config = ConfigDict(from_attributes=True)

@router.get("", response_model=List[AuditLogSchema])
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
