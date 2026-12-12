from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict


class ChangeHistoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    user_id: str
    zone_id: str
    resource_id: str
    resource_type: str
    action: str
    details: dict[str, Any]
    created_at: datetime


class ChangeHistoryListResponse(BaseModel):
    items: list[ChangeHistoryResponse]
    total: int
    page: int
    page_size: int