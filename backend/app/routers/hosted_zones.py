from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select, func
from sqlalchemy.orm import Session

from app.database import get_db

from app.models.hosted_zone import HostedZone
from app.models.dns_record import DNSRecord
from app.models.user import User

from app.schemas.hosted_zone import (
    ZoneCreate,
    ZoneUpdate,
    ZoneResponse,
    ZoneListResponse
)

from app.services.default_records import create_default_records
from app.services.auth import get_current_user
from app.services.hosted_zones import get_owned_zone
from app.services.security import verify_origin
from app.services.change_history import log_change


router = APIRouter(
    prefix="/api/zones",
    tags=["Hosted Zones"],
    dependencies=[Depends(verify_origin)]
)


def zone_response(db, zone):
    count = db.scalar(
        select(func.count())
        .select_from(DNSRecord)
        .where(DNSRecord.zone_id == zone.id)
    )

    result = ZoneResponse.model_validate(zone)
    result.record_count = count

    return result


@router.post("", response_model=ZoneResponse, status_code=201)
def create_zone(
    data: ZoneCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    zone = HostedZone(
        owner_id=current_user.id,
        **data.model_dump()
    )

    db.add(zone)
    db.flush()

    create_default_records(db, zone)

    log_change(
        db,
        current_user.id,
        zone.id,
        zone.id,
        "hosted_zone",
        "CREATE",
        data.model_dump()
    )

    db.commit()
    db.refresh(zone)

    return zone_response(db, zone)


@router.get("", response_model=ZoneListResponse)
def list_zones(
    search: str = "",
    zone_type: str | None = None,
    tier: str | None = None,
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
            raise HTTPException(400, "Invalid zone type")

        stmt = stmt.where(
            HostedZone.zone_type == zone_type
        )

    if tier:
        if tier not in ("standard", "advanced"):
            raise HTTPException(400, "Invalid tier")

        stmt = stmt.where(HostedZone.tier == tier)

    total = db.scalar(
        select(func.count()).select_from(stmt.subquery())
    )

    stmt = stmt.order_by(
        HostedZone.created_at.desc(),
        HostedZone.id
    ).offset(
        (page - 1) * page_size
    ).limit(page_size)

    zones = db.scalars(stmt).all()

    zone_ids = [zone.id for zone in zones]

    counts = dict(
        db.execute(
            select(
                DNSRecord.zone_id,
                func.count(DNSRecord.id)
            )
            .where(DNSRecord.zone_id.in_(zone_ids))
            .group_by(DNSRecord.zone_id)
        ).all()
    )

    items = []

    for zone in zones:
        item = ZoneResponse.model_validate(zone)
        item.record_count = counts.get(zone.id, 0)
        items.append(item)

    return {
        "items": items,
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
    zone = get_owned_zone(
        db, zone_id, current_user.id
    )

    return zone_response(db, zone)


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

    changes = data.model_dump(exclude_unset=True)

    before = {}

    for key, value in changes.items():
        if value is None:
            raise HTTPException(
                422, f"{key} cannot be null"
            )

        before[key] = getattr(zone, key)
        setattr(zone, key, value)

    log_change(
        db,
        current_user.id,
        zone.id,
        zone.id,
        "hosted_zone",
        "UPDATE",
        {
            "before": before,
            "after": changes
        }
    )

    db.commit()
    db.refresh(zone)

    return zone_response(db, zone)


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
            409,
            "Delete all non-default DNS records first"
        )

    log_change(
        db,
        current_user.id,
        zone.id,
        zone.id,
        "hosted_zone",
        "DELETE",
        {
            "domain_name": zone.domain_name,
            "zone_type": zone.zone_type,
            "comment": zone.comment,
            "tier": zone.tier
        }
    )

    db.delete(zone)
    db.commit()