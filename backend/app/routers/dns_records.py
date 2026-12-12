from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select, func, or_
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.database import get_db
from app.models.user import User
from app.models.dns_record import DNSRecord

from app.schemas.dns_record import (
    RecordCreate,
    RecordUpdate,
    RecordResponse,
    RecordListResponse,
    BulkRecordCreate,
    BulkRecordDelete
)

from app.services.auth import get_current_user
from app.services.security import verify_origin
from app.services.hosted_zones import get_owned_zone

from app.services.dns_records import (
    get_record_or_404,
    create_dns_record,
    update_dns_record,
    delete_dns_record
)


router = APIRouter(
    prefix="/api/zones/{zone_id}/records",
    tags=["DNS Records"],
    dependencies=[Depends(verify_origin)]
)


@router.post("", response_model=RecordResponse, status_code=201)
def create_record(
    zone_id: str,
    data: RecordCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    zone = get_owned_zone(db, zone_id, current_user.id)

    try:
        record = create_dns_record(
            db, zone, data, current_user.id
        )

        db.commit()
        db.refresh(record)

        return record

    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Record set conflict")


@router.get("", response_model=RecordListResponse)
def list_records(
    zone_id: str,
    search: str = "",
    record_type: str | None = None,
    routing_policy: str | None = None,
    is_protected: bool | None = None,  # NEW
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
                DNSRecord.name.contains(term, autoescape=True),
                func.lower(DNSRecord.record_type).contains(
                    term, autoescape=True
                )
            )
        )

    if record_type:
        record_type = record_type.upper()

        if record_type not in (
            "A", "AAAA", "CNAME", "MX", "TXT",
            "NS", "PTR", "SRV", "CAA", "SOA"
        ):
            raise HTTPException(400, "Invalid record type")

        stmt = stmt.where(
            DNSRecord.record_type == record_type
        )

    if routing_policy:
        if routing_policy not in (
            "simple", "weighted", "latency", "failover",
            "geolocation", "geoproximity", "multivalue",
            "ip_based"
        ):
            raise HTTPException(400, "Invalid routing policy")

        stmt = stmt.where(
            DNSRecord.routing_policy == routing_policy
        )

    # NEW: Filter records by protection status
    if is_protected is not None:
        stmt = stmt.where(
            DNSRecord.is_protected == is_protected
        )

    total = db.scalar(
        select(func.count()).select_from(stmt.subquery())
    )

    stmt = stmt.order_by(
        DNSRecord.name,
        DNSRecord.record_type,
        DNSRecord.set_identifier,
        DNSRecord.id
    ).offset(
        (page - 1) * page_size
    ).limit(page_size)

    records = db.scalars(stmt).all()

    return {
        "items": records,
        "total": total,
        "page": page,
        "page_size": page_size
    }


@router.post(
    "/bulk",
    response_model=list[RecordResponse],
    status_code=201
)
def bulk_create_records(
    zone_id: str,
    data: BulkRecordCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    zone = get_owned_zone(db, zone_id, current_user.id)

    records = []

    try:
        for item in data.records:
            record = create_dns_record(
                db, zone, item, current_user.id
            )
            records.append(record)

        db.commit()

        for record in records:
            db.refresh(record)

        return records

    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Bulk record conflict")

    except HTTPException:
        db.rollback()
        raise


@router.post("/bulk-delete")
def bulk_delete_records(
    zone_id: str,
    data: BulkRecordDelete,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    get_owned_zone(db, zone_id, current_user.id)

    record_ids = list(dict.fromkeys(data.record_ids))

    try:
        records = [
            get_record_or_404(db, zone_id, record_id)
            for record_id in record_ids
        ]

        for record in records:
            delete_dns_record(
                db, record, current_user.id
            )

        db.commit()

        return {
            "message": "Records deleted successfully",
            "deleted_count": len(records)
        }

    except HTTPException:
        db.rollback()
        raise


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

    try:
        record = update_dns_record(
            db, record, data, current_user.id
        )

        db.commit()
        db.refresh(record)

        return record

    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Record update conflict")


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

    delete_dns_record(
        db, record, current_user.id
    )

    db.commit()