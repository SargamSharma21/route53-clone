import hashlib
import secrets

from datetime import datetime, timedelta, timezone

from fastapi import Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.models.session import UserSession

from app.config import (
    SESSION_COOKIE_NAME,
    SESSION_DURATION_HOURS
)


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def create_session(db: Session, user: User) -> str:
    token = secrets.token_urlsafe(32)

    session = UserSession(
        user_id=user.id,
        token_hash=hash_token(token),
        expires_at=datetime.now(timezone.utc) + timedelta(
            hours=SESSION_DURATION_HOURS
        )
    )

    db.add(session)
    db.commit()

    return token


def get_current_user(
    request: Request,
    db: Session = Depends(get_db)
) -> User:

    token = request.cookies.get(SESSION_COOKIE_NAME)

    if not token:
        raise HTTPException(
            status_code=401,
            detail="Authentication required"
        )

    session = db.scalar(
        select(UserSession).where(
            UserSession.token_hash == hash_token(token)
        )
    )

    if session is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid session"
        )

    expires_at = session.expires_at

    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)

    if expires_at <= datetime.now(timezone.utc):
        db.delete(session)
        db.commit()

        raise HTTPException(
            status_code=401,
            detail="Session expired"
        )

    user = db.get(User, session.user_id)

    if user is None:
        raise HTTPException(
            status_code=401,
            detail="User not found"
        )

    return user


def revoke_session(db: Session, token: str):
    session = db.scalar(
        select(UserSession).where(
            UserSession.token_hash == hash_token(token)
        )
    )

    if session:
        db.delete(session)
        db.commit()