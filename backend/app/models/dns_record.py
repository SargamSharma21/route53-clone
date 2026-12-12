from datetime import datetime, timezone
from uuid import uuid4

from sqlalchemy import (
    String,
    Integer,
    Boolean,
    DateTime,
    ForeignKey,
    JSON,
    CheckConstraint,
    UniqueConstraint
)

from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


def generate_record_id():
    return "R" + uuid4().hex[:13].upper()


class DNSRecord(Base):
    __tablename__ = "dns_records"

    __table_args__ = (
        UniqueConstraint(
            "zone_id",
            "name",
            "record_type",
            name="unique_record_set"
        ),
        CheckConstraint(
            "ttl >= 0 AND ttl <= 2147483647",
            name="valid_ttl"
        ),
        CheckConstraint(
            "record_type IN "
            "('A','AAAA','CNAME','MX','TXT','NS',"
            "'PTR','SRV','CAA','SOA')",
            name="valid_record_type"
        ),
    )

    id: Mapped[str] = mapped_column(
        String(32),
        primary_key=True,
        default=generate_record_id
    )

    zone_id: Mapped[str] = mapped_column(
        ForeignKey("hosted_zones.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    name: Mapped[str] = mapped_column(
        String(253),
        nullable=False
    )

    record_type: Mapped[str] = mapped_column(
        String(10),
        nullable=False
    )

    values: Mapped[list[str]] = mapped_column(
        JSON,
        nullable=False
    )

    ttl: Mapped[int] = mapped_column(
        Integer,
        default=300,
        nullable=False
    )

    routing_policy: Mapped[str] = mapped_column(
        String(30),
        default="simple",
        nullable=False
    )

    is_default: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False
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