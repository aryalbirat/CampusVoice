from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlalchemy.orm import Session

from .. import auth, models, schemas
from ..database import get_db, lock_writes

router = APIRouter(prefix="/api/auth", tags=["auth"])

LEGACY_DEMO_PASSWORDS = {
    "admin@civictrack.gov": "admin123",
    "staff@civictrack.gov": "staff123",
}


def session_response(user, response):
    token = auth.create_access_token(user.id, user.session_version)
    auth.set_session(response, token)
    return schemas.Token(access_token=token, user=schemas.SessionUserOut.model_validate(user))


@router.post("/register", response_model=schemas.Token, status_code=201)
def register(payload: schemas.StudentRegistration, response: Response, db: Session = Depends(get_db)):
    user = auth.create_user(db, payload, models.RoleEnum.citizen, study_profile=payload.study_profile)
    return session_response(user, response)


@router.post("/login", response_model=schemas.Token)
def login(payload: schemas.UserLogin, response: Response, db: Session = Depends(get_db)):
    user = auth.email_query(db, payload.email).order_by(models.User.id).first()
    if not user or not user.is_active or LEGACY_DEMO_PASSWORDS.get(payload.email.lower()) == payload.password or not auth.verify_password(
        payload.password, user.hashed_password
    ):
        raise HTTPException(401, "Incorrect email or password")
    return session_response(user, response)


@router.post("/logout", status_code=204)
def logout(request: Request):
    if request.headers.get("X-CampusVoice-Request") != "1":
        raise HTTPException(403, "Session requests must use the CampusVoice client")
    response = Response(status_code=204)
    response.delete_cookie(auth.COOKIE_NAME, path="/api", httponly=True, samesite="strict", secure=auth.SECURE_COOKIE)
    return response


@router.get("/me", response_model=schemas.SessionUserOut)
def me(user: models.User = Depends(auth.require_user)):
    return user


@router.put("/study-profile", response_model=schemas.StudyProfileValues)
def update_study_profile(
    payload: schemas.StudyProfileValues,
    db: Session = Depends(get_db),
    user: models.User = Depends(auth.require_student),
):
    lock_writes(db)
    auth.require_unchanged_session(db, user)
    fields = payload.model_dump()
    profile = user.study_profile
    if all(value is None for value in fields.values()):
        user.study_profile = None
    elif profile is None:
        user.study_profile = models.StudyProfile(**fields)
    else:
        for key, value in fields.items():
            setattr(profile, key, value)
    db.commit()
    return payload
