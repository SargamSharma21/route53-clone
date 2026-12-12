from fastapi import APIRouter, Depends, Query
from sqlalchemy import select, func
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.models.change_history import ChangeHistory

from app.schemas.change_history import (
    ChangeHistoryListResponse
)

from app.services.auth import get_current_user


router = APIRouter(
    prefix="/api/history",
    tags=["Change History"]
)


@router.get("", response_model=ChangeHistoryListResponse)
def list_history(
    zone_id: str | None = None,
    action: str | None = None,
    resource_type: str | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    stmt = select(ChangeHistory).where(
        ChangeHistory.user_id == current_user.id
    )

    if zone_id:
        stmt = stmt.where(
            ChangeHistory.zone_id == zone_id
        )

    if action:
        stmt = stmt.where(
            ChangeHistory.action == action.upper()
        )

    if resource_type:
        stmt = stmt.where(
            ChangeHistory.resource_type == resource_type
        )

    total = db.scalar(
        select(func.count()).select_from(stmt.subquery())
    )

    stmt = stmt.order_by(
        ChangeHistory.created_at.desc(),
        ChangeHistory.id
    ).offset(
        (page - 1) * page_size
    ).limit(page_size)

    entries = db.scalars(stmt).all()

    return {
        "items": entries,
        "total": total,
        "page": page,
        "page_size": page_size
    }