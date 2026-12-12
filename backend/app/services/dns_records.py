from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.dns_record import DNSRecord
from app.models.hosted_zone import HostedZone
from app.schemas.dns_record import RecordCreate, RecordUpdate

from app.validators.dns import (
    normalize_record_name,
    validate_record_values
)
from app.validators.alias import validate_alias
from app.validators.routing import validate_routing_config

from app.services.change_history import log_change


def get_record_or_404(db, zone_id, record_id):
    record = db.scalar(
        select(DNSRecord).where(
            DNSRecord.id == record_id,
            DNSRecord.zone_id == zone_id
        )
    )

    if record is None:
        raise HTTPException(404, "DNS record not found")

    return record


def check_record_conflicts(
    db, zone_id, name, record_type,
    domain, policy, identifier, config
):
    if record_type == "CNAME" and name == domain:
        raise HTTPException(
            422, "CNAME cannot exist at the zone apex"
        )

    existing = db.scalars(
        select(DNSRecord).where(
            DNSRecord.zone_id == zone_id,
            DNSRecord.name == name
        )
    ).all()

    for record in existing:

        if record.record_type != record_type:
            if (
                record_type == "CNAME"
                or record.record_type == "CNAME"
            ):
                raise HTTPException(
                    409,
                    "CNAME cannot coexist with other record types"
                )
            continue

        if record.routing_policy != policy:
            raise HTTPException(
                409,
                "Record sets must use the same routing policy"
            )

        if policy == "simple":
            raise HTTPException(
                409, "Record set already exists"
            )

        if record.set_identifier == identifier:
            raise HTTPException(
                409, "Set identifier already exists"
            )

        unique_fields = {
            "failover": "role",
            "latency": "region",
            "geolocation": "location"
        }

        field = unique_fields.get(policy)

        if field and record.routing_config.get(field) == config.get(field):
            raise HTTPException(
                409, f"Duplicate routing {field}"
            )


def record_snapshot(record):
    return {
        "name": record.name,
        "record_type": record.record_type,
        "values": record.values,
        "ttl": record.ttl,
        "routing_policy": record.routing_policy,
        "routing_config": record.routing_config,
        "set_identifier": record.set_identifier,
        "is_protected": record.is_protected,
        "comment": record.comment,
        "is_alias": record.is_alias,
        "alias_target": record.alias_target,
        "health_check_id": record.health_check_id
    }


def create_dns_record(
    db: Session,
    zone: HostedZone,
    data: RecordCreate,
    user_id: str
):
    name = normalize_record_name(
        data.name, zone.domain_name
    )

    identifier = data.set_identifier.strip()

    validate_routing_config(
        data.routing_policy,
        data.routing_config,
        identifier
    )

    validate_alias(
        data.record_type,
        data.is_alias,
        data.alias_target,
        data.values
    )

    if data.is_alias and data.routing_policy == "multivalue":
        raise HTTPException(
            422, "Multivalue routing does not support aliases"
        )

    values = (
        [] if data.is_alias
        else validate_record_values(
            data.record_type, data.values
        )
    )

    check_record_conflicts(
        db,
        zone.id,
        name,
        data.record_type,
        zone.domain_name,
        data.routing_policy,
        identifier,
        data.routing_config
    )

    payload = data.model_dump()

    payload.update({
        "name": name,
        "values": values,
        "set_identifier": identifier
    })

    record = DNSRecord(
        zone_id=zone.id,
        is_default=False,
        **payload
    )

    db.add(record)
    db.flush()

    log_change(
        db,
        user_id,
        zone.id,
        record.id,
        "dns_record",
        "CREATE",
        record_snapshot(record)
    )

    return record


def update_dns_record(
    db: Session,
    record: DNSRecord,
    data: RecordUpdate,
    user_id: str
):
    if record.is_default:
        raise HTTPException(
            400, "Default records cannot be modified"
        )

    before = record_snapshot(record)

    changes = data.model_dump(exclude_unset=True)
    if record.is_protected:
        if changes != {"is_protected": False}:
            raise HTTPException(
                status_code=409,
                detail="Disable record protection before modifying"
            )

    nullable_fields = {
        "alias_target",
        "health_check_id"
    }

    for key, value in changes.items():
        if value is None and key not in nullable_fields:
            raise HTTPException(
                422, f"{key} cannot be null"
            )

    merged = {**before, **changes}

    validate_routing_config(
        record.routing_policy,
        merged["routing_config"],
        record.set_identifier
    )

    validate_alias(
        record.record_type,
        merged["is_alias"],
        merged["alias_target"],
        merged["values"]
    )

    if (
        merged["is_alias"]
        and record.routing_policy == "multivalue"
    ):
        raise HTTPException(
            422, "Multivalue routing does not support aliases"
        )

    unique_fields = {
        "failover": "role",
        "latency": "region",
        "geolocation": "location"
    }

    field = unique_fields.get(record.routing_policy)

    if field:
        siblings = db.scalars(
            select(DNSRecord).where(
                DNSRecord.zone_id == record.zone_id,
                DNSRecord.name == record.name,
                DNSRecord.record_type == record.record_type,
                DNSRecord.id != record.id
            )
        ).all()

        for sibling in siblings:
            if sibling.routing_config.get(field) == merged["routing_config"].get(field):
                raise HTTPException(
                    409, f"Duplicate routing {field}"
                )

    merged["values"] = (
        [] if merged["is_alias"]
        else validate_record_values(
            record.record_type,
            merged["values"]
        )
    )

    for key in changes:
        setattr(record, key, merged[key])

    record.values = merged["values"]

    db.flush()

    log_change(
        db,
        user_id,
        record.zone_id,
        record.id,
        "dns_record",
        "UPDATE",
        {
            "before": before,
            "after": record_snapshot(record)
        }
    )

    return record


def delete_dns_record(
    db: Session,
    record: DNSRecord,
    user_id: str
):
    if record.is_default:
        raise HTTPException(
            400, "Default records cannot be deleted"
        )

    if record.is_protected:
        raise HTTPException(
            409,
            "Disable record protection before deleting"
        )

    log_change(
        db,
        user_id,
        record.zone_id,
        record.id,
        "dns_record",
        "DELETE",
        record_snapshot(record)
    )

    db.delete(record)
    db.flush()