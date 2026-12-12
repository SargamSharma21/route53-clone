from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


RecordType = Literal[
    "A", "AAAA", "CNAME", "MX",
    "TXT", "NS", "PTR", "SRV", "CAA"
]


class RecordCreate(BaseModel):
    name: str = Field(default="", max_length=253)
    record_type: RecordType
    values: list[str] = Field(min_length=1)
    ttl: int = Field(default=300, ge=0, le=2147483647)
    routing_policy: Literal["simple"] = "simple"


class RecordUpdate(BaseModel):
    values: list[str] = Field(min_length=1)
    ttl: int = Field(ge=0, le=2147483647)


class RecordResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    zone_id: str
    name: str
    record_type: str
    values: list[str]
    ttl: int
    routing_policy: str
    is_default: bool
    created_at: datetime
    updated_at: datetime


class RecordListResponse(BaseModel):
    items: list[RecordResponse]
    total: int
    page: int
    page_size: int