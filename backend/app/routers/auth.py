from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Request,
    Response
)

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User

from app.schemas.auth import LoginRequest, UserResponse

from app.services.auth import (
    create_session,
    get_current_user,
    revoke_session
)

from app.services.passwords import verify_password
from app.services.security import verify_origin

from app.config import (
    DEMO_ACCOUNTS,
    DUMMY_PASSWORD_HASH,
    SESSION_COOKIE_NAME,
    SESSION_DURATION_HOURS,
    COOKIE_SECURE
)


router = APIRouter(
    prefix="/api/auth",
    tags=["Authentication"],
    dependencies=[Depends(verify_origin)]
)


@router.post("/login", response_model=UserResponse)
def login(
    data: LoginRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db)
):
    email = data.email.strip().lower()

    account = DEMO_ACCOUNTS.get(email)

    stored_hash = (
        account["password_hash"]
        if account is not None
        else DUMMY_PASSWORD_HASH
    )

    password_valid = verify_password(
        data.password,
        stored_hash
    )

    if account is None or not password_valid:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    user = db.scalar(
        select(User).where(User.email == email)
    )

    if user is None:
        user = User(
            email=email,
            display_name=account["display_name"]
        )

        db.add(user)
        db.commit()
        db.refresh(user)

    old_token = request.cookies.get(SESSION_COOKIE_NAME)

    if old_token:
        revoke_session(db, old_token)

    token = create_session(db, user)

    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=token,
        httponly=True,
        secure=COOKIE_SECURE,
        samesite="lax",
        max_age=SESSION_DURATION_HOURS * 3600,
        path="/"
    )

    return user


@router.get("/me", response_model=UserResponse)
def me(
    current_user: User = Depends(get_current_user)
):
    return current_user


@router.post("/logout")
def logout(
    request: Request,
    response: Response,
    db: Session = Depends(get_db)
):
    token = request.cookies.get(SESSION_COOKIE_NAME)

    if token:
        revoke_session(db, token)

    response.delete_cookie(
        key=SESSION_COOKIE_NAME,
        path="/",
        httponly=True,
        secure=COOKIE_SECURE,
        samesite="lax"
    )

    return {"message": "Logged out successfully"}