from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.hosted_zone import HostedZone

def get_owned_zone(
    db: Session,
    zone_id: str,
    user_id: str
) -> HostedZone:

    zone = db.scalar(
        select(HostedZone).where(
            HostedZone.id == zone_id,
            HostedZone.owner_id == user_id
        )
    )

    if zone is None:
        raise HTTPException(
            status_code=404,
            detail="Hosted zone not found"
        )

    return zone