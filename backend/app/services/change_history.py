from sqlalchemy.orm import Session

from app.models.change_history import ChangeHistory


def log_change(
    db: Session,
    user_id: str,
    zone_id: str,
    resource_id: str,
    resource_type: str,
    action: str,
    details: dict
):
    entry = ChangeHistory(
        user_id=user_id,
        zone_id=zone_id,
        resource_id=resource_id,
        resource_type=resource_type,
        action=action,
        details=details
    )

    db.add(entry)