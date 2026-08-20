from typing import Optional
import datetime
from datetime import timezone

from sqlalchemy.ext.asyncio import AsyncSession

from app.models import AuditLog


async def log_audit(db: AsyncSession, entity_type: str, entity_id: int, action: str, changed_by: str, old_state: Optional[dict] = None, new_state: Optional[dict] = None):
    changes = {}
    if old_state is not None:
        changes["old"] = old_state
    if new_state is not None:
        changes["new"] = new_state
        
    log = AuditLog(
        entity_type=entity_type,
        entity_id=entity_id,
        action=action,
        changed_by=changed_by,
        changed_at=datetime.datetime.now(timezone.utc),
        changes=changes
    )
    db.add(log)
    # The caller is responsible for db.commit() or db.flush()
