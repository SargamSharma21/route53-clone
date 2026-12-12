from fastapi import HTTPException

from app.validators.dns import is_valid_domain


def validate_alias(
    record_type: str,
    is_alias: bool,
    alias_target: str | None,
    values: list[str]
):
    if not is_alias:
        if alias_target is not None:
            raise HTTPException(
                status_code=422,
                detail="Non-alias records cannot have an alias target"
            )

        if not values:
            raise HTTPException(
                status_code=422,
                detail="At least one record value is required"
            )

        return

    if record_type not in ("A", "AAAA"):
        raise HTTPException(
            status_code=422,
            detail="Alias records currently support A and AAAA types"
        )

    if not alias_target or not is_valid_domain(alias_target):
        raise HTTPException(
            status_code=422,
            detail="A valid alias target is required"
        )

    if values:
        raise HTTPException(
            status_code=422,
            detail="Alias records cannot contain regular record values"
        )

    