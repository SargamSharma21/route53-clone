from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.database import get_db
from app.models.user import User
from app.models.zone_tag import ZoneTag

from app.schemas.zone_tag import (
    TagCreate,
    TagUpdate,
    TagResponse
)

from app.services.auth import get_current_user
from app.services.security import verify_origin
from app.services.hosted_zones import get_owned_zone
from app.services.change_history import log_change


router = APIRouter(
    prefix="/api/zones/{zone_id}/tags",
    tags=["Zone Tags"],
    dependencies=[Depends(verify_origin)]
)


def get_tag_or_404(db, zone_id, tag_id):
    tag = db.scalar(
        select(ZoneTag).where(
            ZoneTag.id == tag_id,
            ZoneTag.zone_id == zone_id
        )
    )

    if tag is None:
        raise HTTPException(404, "Tag not found")

    return tag


@router.get("", response_model=list[TagResponse])
def list_tags(
    zone_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    get_owned_zone(db, zone_id, current_user.id)

    return db.scalars(
        select(ZoneTag)
        .where(ZoneTag.zone_id == zone_id)
        .order_by(ZoneTag.key)
    ).all()


@router.post("", response_model=TagResponse, status_code=201)
def create_tag(
    zone_id: str,
    data: TagCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    get_owned_zone(db, zone_id, current_user.id)

    tag = ZoneTag(
        zone_id=zone_id,
        **data.model_dump()
    )

    db.add(tag)

    try:
        db.flush()

        log_change(
            db,
            current_user.id,
            zone_id,
            tag.id,
            "zone_tag",
            "CREATE",
            data.model_dump()
        )

        db.commit()
        db.refresh(tag)

        return tag

    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Tag key already exists")


@router.patch("/{tag_id}", response_model=TagResponse)
def update_tag(
    zone_id: str,
    tag_id: str,
    data: TagUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    get_owned_zone(db, zone_id, current_user.id)

    tag = get_tag_or_404(db, zone_id, tag_id)

    old_value = tag.value
    tag.value = data.value

    log_change(
        db,
        current_user.id,
        zone_id,
        tag.id,
        "zone_tag",
        "UPDATE",
        {
            "key": tag.key,
            "old_value": old_value,
            "new_value": tag.value
        }
    )

    db.commit()
    db.refresh(tag)

    return tag


@router.delete("/{tag_id}", status_code=204)
def delete_tag(
    zone_id: str,
    tag_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    get_owned_zone(db, zone_id, current_user.id)

    tag = get_tag_or_404(db, zone_id, tag_id)

    log_change(
        db,
        current_user.id,
        zone_id,
        tag.id,
        "zone_tag",
        "DELETE",
        {
            "key": tag.key,
            "value": tag.value
        }
    )

    db.delete(tag)
    db.commit()