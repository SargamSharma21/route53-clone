from datetime import datetime, timezone
from uuid import uuid4

from sqlalchemy import String, DateTime, CheckConstraint ,  ForeignKey
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base

def generate_zone_id():
    return "Z" + uuid4().hex[:13].upper()


class HostedZone(Base):
    __tablename__ = "hosted_zones"

    __table_args__ = (
        CheckConstraint(
            "zone_type IN ('public', 'private')",
            name="valid_zone_type"
        ),
        CheckConstraint(
            "tier IN ('standard', 'advanced')",
            name="valid_zone_tier"
        ),
    )

    id: Mapped[str] = mapped_column(
        String(32),
        primary_key=True,
        default=generate_zone_id
    )

    tier: Mapped[str] = mapped_column(
        String(20),
        default="standard",
        server_default="standard",
        nullable=False
    )

    owner_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    domain_name: Mapped[str] = mapped_column(
        String(253),
        nullable=False,
        index=True
    )

    zone_type: Mapped[str] = mapped_column(
        String(10),
        default="public",
        nullable=False
    )

    comment: Mapped[str] = mapped_column(
        String(256),
        default=""
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc)
    )