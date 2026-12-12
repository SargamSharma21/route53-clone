from fastapi import Request, HTTPException

from app.config import ALLOWED_ORIGINS


def verify_origin(request: Request):
    if request.method in ("GET", "HEAD", "OPTIONS"):
        return

    origin = request.headers.get("origin")

    if origin not in ALLOWED_ORIGINS:
        raise HTTPException(
            status_code=403,
            detail="Request origin not allowed"
        )