from datetime import datetime
from typing import Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator
)

import re


class ZoneCreate(BaseModel):
    domain_name: str = Field(
        min_length=1, max_length=253
    )

    zone_type: Literal["public", "private"] = "public"

    comment: str = Field(
        default="", max_length=256
    )

    tier: Literal["standard", "advanced"] = "standard"

    @field_validator("domain_name")
    @classmethod
    def validate_domain(cls, value: str):
        value = value.strip().lower().rstrip(".")

        pattern = r"^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$"

        if not value or not all(
            re.fullmatch(pattern, label)
            for label in value.split(".")
        ):
            raise ValueError("Invalid domain name")

        return value


class ZoneUpdate(BaseModel):
    comment: str | None = Field(
        default=None, max_length=256
    )

    tier: Literal["standard", "advanced"] | None = None


class ZoneResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    domain_name: str
    zone_type: str
    comment: str
    tier: str
    record_count: int = 0

    created_at: datetime
    updated_at: datetime


class ZoneListResponse(BaseModel):
    items: list[ZoneResponse]
    total: int
    page: int
    page_size: int