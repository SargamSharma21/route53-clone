from uuid import uuid4

from sqlalchemy import String, ForeignKey, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class ZoneTag(Base):
    __tablename__ = "zone_tags"

    __table_args__ = (
        UniqueConstraint(
            "zone_id",
            "key",
            name="unique_zone_tag"
        ),
    )

    id: Mapped[str] = mapped_column(
        String(36),
        primary_key=True,
        default=lambda: str(uuid4())
    )

    zone_id: Mapped[str] = mapped_column(
        ForeignKey(
            "hosted_zones.id",
            ondelete="CASCADE"
        ),
        nullable=False,
        index=True
    )

    key: Mapped[str] = mapped_column(
        String(128),
        nullable=False
    )

    value: Mapped[str] = mapped_column(
        String(256),
        default="",
        nullable=False
    )