from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator
)


class TagCreate(BaseModel):
    key: str = Field(min_length=1, max_length=128)
    value: str = Field(default="", max_length=256)

    @field_validator("key")
    @classmethod
    def validate_key(cls, value):
        value = value.strip()

        if not value:
            raise ValueError("Tag key cannot be empty")

        return value


class TagUpdate(BaseModel):
    value: str = Field(max_length=256)


class TagResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    zone_id: str
    key: str
    value: str