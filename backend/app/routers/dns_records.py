from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select, func, or_
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.database import get_db
from app.models.hosted_zone import HostedZone
from app.models.dns_record import DNSRecord
from app.models.user import User
from app.services.auth import get_current_user
from app.services.hosted_zones import get_owned_zone
from app.services.security import verify_origin

from app.schemas.dns_record import (
    RecordCreate,
    RecordUpdate,
    RecordResponse,
    RecordListResponse
)

from app.validators.dns import (
    normalize_record_name,
    validate_record_values
)

router = APIRouter(
    prefix="/api/zones/{zone_id}/records",
    tags=["DNS Records"],
    dependencies=[Depends(verify_origin)]
)

def get_zone_or_404(db: Session, zone_id: str):
    zone = db.get(HostedZone, zone_id)

    if zone is None:
        raise HTTPException(
            status_code=404,
            detail="Hosted zone not found"
        )

    return zone


def get_record_or_404(
    db: Session,
    zone_id: str,
    record_id: str
):
    record = db.scalar(
        select(DNSRecord).where(
            DNSRecord.id == record_id,
            DNSRecord.zone_id == zone_id
        )
    )

    if record is None:
        raise HTTPException(
            status_code=404,
            detail="DNS record not found"
        )

    return record


def check_record_conflicts(
    db: Session,
    zone_id: str,
    name: str,
    record_type: str,
    domain: str
):
    if record_type == "CNAME" and name == domain:
        raise HTTPException(
            status_code=422,
            detail="CNAME cannot be created at the zone apex"
        )

    existing_records = db.scalars(
        select(DNSRecord).where(
            DNSRecord.zone_id == zone_id,
            DNSRecord.name == name
        )
    ).all()

    for record in existing_records:

        if record.record_type == record_type:
            raise HTTPException(
                status_code=409,
                detail="Record set already exists"
            )

        if (
            record_type == "CNAME"
            or record.record_type == "CNAME"
        ):
            raise HTTPException(
                status_code=409,
                detail="CNAME cannot coexist with other record types"
            )


@router.post("", response_model=RecordResponse, status_code=201)
def create_record(
    zone_id: str,
    data: RecordCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    zone = get_owned_zone(
        db, zone_id, current_user.id
    )

    name = normalize_record_name(
        data.name,
        zone.domain_name
    )

    values = validate_record_values(
        data.record_type,
        data.values
    )

    check_record_conflicts(
        db,
        zone_id,
        name,
        data.record_type,
        zone.domain_name
    )

    record = DNSRecord(
        zone_id=zone_id,
        name=name,
        record_type=data.record_type,
        values=values,
        ttl=data.ttl,
        routing_policy=data.routing_policy,
        is_default=False
    )

    db.add(record)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Record conflicts with an existing record set"
        )

    db.refresh(record)

    return record



@router.get("", response_model=RecordListResponse)
def list_records(
    zone_id: str,
    search: str = "",
    record_type: str | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    get_owned_zone(db, zone_id, current_user.id)

    stmt = select(DNSRecord).where(
        DNSRecord.zone_id == zone_id
    )

    if search:
        term = search.strip().lower()

        stmt = stmt.where(
            or_(
                DNSRecord.name.contains(
                    term, autoescape=True
                ),
                func.lower(
                    DNSRecord.record_type
                ).contains(term, autoescape=True)
            )
        )

    if record_type:
        record_type = record_type.upper()

        if record_type not in (
            "A", "AAAA", "CNAME", "MX",
            "TXT", "NS", "PTR", "SRV",
            "CAA", "SOA"
        ):
            raise HTTPException(
                status_code=400,
                detail="Invalid record type"
            )

        stmt = stmt.where(
            DNSRecord.record_type == record_type
        )

    total = db.scalar(
        select(func.count()).select_from(
            stmt.subquery()
        )
    )

    stmt = stmt.order_by(
        DNSRecord.name,
        DNSRecord.record_type,
        DNSRecord.id
    )

    stmt = stmt.offset(
        (page - 1) * page_size
    ).limit(page_size)

    records = db.scalars(stmt).all()

    return {
        "items": records,
        "total": total,
        "page": page,
        "page_size": page_size
    }


@router.get("/{record_id}", response_model=RecordResponse)
def get_record(
    zone_id: str,
    record_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    get_owned_zone(db, zone_id, current_user.id)

    return get_record_or_404(
        db, zone_id, record_id
    )

@router.patch("/{record_id}", response_model=RecordResponse)
def update_record(
    zone_id: str,
    record_id: str,
    data: RecordUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    get_owned_zone(db, zone_id, current_user.id)

    record = get_record_or_404(
        db, zone_id, record_id
    )

    if record.is_default:
        raise HTTPException(
            status_code=400,
            detail="Default DNS records cannot be modified"
        )

    values = validate_record_values(
        record.record_type,
        data.values
    )

    record.values = values
    record.ttl = data.ttl

    db.commit()
    db.refresh(record)

    return record


@router.delete("/{record_id}", status_code=204)
def delete_record(
    zone_id: str,
    record_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    get_owned_zone(db, zone_id, current_user.id)

    record = get_record_or_404(
        db, zone_id, record_id
    )

    if record.is_default:
        raise HTTPException(
            status_code=400,
            detail="Default DNS records cannot be deleted"
        )

    db.delete(record)
    db.commit()