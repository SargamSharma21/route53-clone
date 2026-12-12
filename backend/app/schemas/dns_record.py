from datetime import datetime
from typing import Literal, Any

from pydantic import BaseModel, ConfigDict, Field

RecordType = Literal[
    "A", "AAAA", "CNAME", "MX", "TXT",
    "NS", "PTR", "SRV", "CAA"
]

RoutingPolicy = Literal[
    "simple",
    "weighted",
    "latency",
    "failover",
    "geolocation",
    "geoproximity",
    "multivalue",
    "ip_based"
]


class RecordCreate(BaseModel):
    name: str = Field(default="", max_length=253)
    record_type: RecordType
    values: list[str] = Field(default_factory=list)
    ttl: int = Field(default=300, ge=0, le=2147483647)

    routing_policy: RoutingPolicy = "simple"
    routing_config: dict[str, Any] = Field(default_factory=dict)
    set_identifier: str = Field(default="", max_length=128)

    is_protected: bool = False
    comment: str = Field(default="", max_length=256)

    is_alias: bool = False
    alias_target: str | None = Field(default=None, max_length=253)

    health_check_id: str | None = Field(default=None, max_length=128)


class RecordUpdate(BaseModel):
    values: list[str] | None = None
    ttl: int | None = Field(default=None, ge=0, le=2147483647)

    is_protected: bool | None = None
    comment: str | None = Field(default=None, max_length=256)

    is_alias: bool | None = None
    alias_target: str | None = Field(default=None, max_length=253)

    routing_config: dict[str, Any] | None = None
    health_check_id: str | None = Field(default=None, max_length=128)


class RecordResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    zone_id: str
    name: str
    record_type: str
    values: list[str]
    ttl: int

    routing_policy: str
    routing_config: dict[str, Any]
    set_identifier: str

    is_default: bool
    is_protected: bool
    comment: str

    is_alias: bool
    alias_target: str | None
    health_check_id: str | None

    created_at: datetime
    updated_at: datetime


class RecordListResponse(BaseModel):
    items: list[RecordResponse]
    total: int
    page: int
    page_size: int


class BulkRecordCreate(BaseModel):
    records: list[RecordCreate] = Field(
        min_length=1,
        max_length=100
    )


class BulkRecordDelete(BaseModel):
    record_ids: list[str] = Field(
        min_length=1,
        max_length=100
    )