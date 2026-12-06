import os
import secrets
from datetime import datetime, timedelta, timezone

from fastapi import Depends, HTTPException, Request, Response
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt
from passlib.context import CryptContext
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from . import models
from .database import get_db

SECRET_KEY = os.environ.get("CAMPUSVOICE_JWT_SECRET")
if SECRET_KEY is not None and len(SECRET_KEY.encode("utf-8")) < 32:
    raise RuntimeError("CAMPUSVOICE_JWT_SECRET must be at least 32 bytes.")
SECRET_KEY = SECRET_KEY or secrets.token_urlsafe(48)
ALGORITHM = "HS256"
ISSUER = "CampusVoice"
TOKEN_MINUTES = 120
COOKIE_NAME = "campusvoice_session"
SECURE_COOKIE = os.environ.get("CAMPUSVOICE_SECURE_COOKIE") == "1"

pwd_context = CryptContext(schemes=["bcrypt"], bcrypt__rounds=12, deprecated="auto")
bearer_scheme = HTTPBearer(auto_error=False)


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)


def create_access_token(user_id: int, session_version: int = 0) -> str:
    now = datetime.now(timezone.utc)
    return jwt.encode(
        {"sub": str(user_id), "iss": ISSUER, "iat": now, "exp": now + timedelta(minutes=TOKEN_MINUTES),
         "ver": session_version},
        SECRET_KEY, algorithm=ALGORITHM,
    )


def set_session(response: Response, token: str):
    response.set_cookie(COOKIE_NAME, token, max_age=TOKEN_MINUTES * 60, httponly=True,
                        secure=SECURE_COOKIE, samesite="strict", path="/api")


def unauthorized():
    return HTTPException(401, "Authentication required", headers={"WWW-Authenticate": "Bearer"})


def get_current_user(
    request: Request,
    bearer: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> models.User | None:
    token = bearer.credentials if bearer else request.cookies.get(COOKIE_NAME)
    if not token:
        return None
    if not bearer and request.method not in ("GET", "HEAD", "OPTIONS"):
        if request.headers.get("X-CampusVoice-Request") != "1":
            raise HTTPException(403, "Session requests must use the CampusVoice client")
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM], issuer=ISSUER,
                             options={"require_exp": True, "require_sub": True})
        user_id = int(payload["sub"])
        if not 0 < user_id < 2**63:
            raise ValueError
    except (JWTError, ValueError, TypeError):
        raise unauthorized() from None
    user = db.get(models.User, user_id)
    if not user or not user.is_active or user.session_version != payload.get("ver", 0):
        raise unauthorized()
    return user


def require_user(user: models.User | None = Depends(get_current_user)):
    if not user:
        raise unauthorized()
    return user


def require_unchanged_session(db, user):
    version = user.session_version
    db.refresh(user, attribute_names=["is_active", "session_version"])
    if not user.is_active or user.session_version != version:
        raise unauthorized()


def require_student(user: models.User = Depends(require_user)):
    if user.role != models.RoleEnum.citizen:
        raise HTTPException(403, "Student access required")
    return user


def require_staff(user: models.User = Depends(require_user)):
    if user.role not in (models.RoleEnum.staff, models.RoleEnum.admin):
        raise HTTPException(403, "Staff or administrator access required")
    return user


def require_admin(user: models.User = Depends(require_user)):
    if user.role != models.RoleEnum.admin:
        raise HTTPException(403, "Administrator access required")
    return user


def email_query(db, email):
    return db.query(models.User).filter(func.lower(models.User.email) == email.lower())


def create_user(db, payload, role, department_id=None, study_profile=None):
    if email_query(db, payload.email).first():
        raise HTTPException(409, "An account with this email already exists")
    user = models.User(name=payload.name, email=payload.email.lower(),
                       hashed_password=hash_password(payload.password), role=role, department_id=department_id)
    if study_profile and any(value is not None for value in study_profile.model_dump().values()):
        user.study_profile = models.StudyProfile(**study_profile.model_dump())
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Account could not be created") from None
    return user
