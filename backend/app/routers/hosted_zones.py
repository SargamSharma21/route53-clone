from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select, func
from sqlalchemy.orm import Session
from app.services.default_records import create_default_records
from app.models.dns_record import DNSRecord
from app.database import get_db
from app.models.hosted_zone import HostedZone
from app.models.user import User
from app.services.auth import get_current_user
from app.services.hosted_zones import get_owned_zone
from app.services.security import verify_origin
from app.schemas.hosted_zone import (
    ZoneCreate,
    ZoneUpdate,
    ZoneResponse,
    ZoneListResponse
)

router = APIRouter(
    prefix="/api/zones",
    tags=["Hosted Zones"],
    dependencies=[Depends(verify_origin)]
)
@router.post("", response_model=ZoneResponse, status_code=201)
def create_zone(
    data: ZoneCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    zone = HostedZone(
        owner_id=current_user.id,
        domain_name=data.domain_name,
        zone_type=data.zone_type,
        comment=data.comment
    )

    db.add(zone)
    db.flush()

    create_default_records(db, zone)

    db.commit()
    db.refresh(zone)

    return zone

@router.get("", response_model=ZoneListResponse)
def list_zones(
    search: str = "",
    zone_type: str | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    stmt = select(HostedZone).where(
        HostedZone.owner_id == current_user.id
    )

    if search:
        stmt = stmt.where(
            HostedZone.domain_name.contains(
                search.strip().lower(),
                autoescape=True
            )
        )

    if zone_type:
        if zone_type not in ("public", "private"):
            raise HTTPException(
                status_code=400,
                detail="Invalid zone type"
            )

        stmt = stmt.where(
            HostedZone.zone_type == zone_type
        )

    total = db.scalar(
        select(func.count()).select_from(stmt.subquery())
    )

    stmt = stmt.order_by(
        HostedZone.created_at.desc(),
        HostedZone.id
    )

    stmt = stmt.offset(
        (page - 1) * page_size
    ).limit(page_size)

    zones = db.scalars(stmt).all()

    return {
        "items": zones,
        "total": total,
        "page": page,
        "page_size": page_size
    }

@router.get("/{zone_id}", response_model=ZoneResponse)
def get_zone(
    zone_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # zone = db.get(HostedZone, zone_id)

    return get_owned_zone(
        db, zone_id, current_user.id
    )

@router.patch("/{zone_id}", response_model=ZoneResponse)
def update_zone(
    zone_id: str,
    data: ZoneUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    zone = get_owned_zone(
        db, zone_id, current_user.id
    )

    zone.comment = data.comment

    db.commit()
    db.refresh(zone)

    return zone

@router.delete("/{zone_id}", status_code=204)
def delete_zone(
    zone_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    zone = get_owned_zone(
        db, zone_id, current_user.id
    )

    custom_record_count = db.scalar(
        select(func.count())
        .select_from(DNSRecord)
        .where(
            DNSRecord.zone_id == zone_id,
            DNSRecord.is_default == False
        )
    )

    if custom_record_count > 0:
        raise HTTPException(
            status_code=409,
            detail="Delete all non-default DNS records before deleting the hosted zone"
        )

    db.delete(zone)
    db.commit()