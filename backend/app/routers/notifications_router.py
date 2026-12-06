from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from .. import auth, models, schemas
from ..database import get_db

router = APIRouter(prefix="/api/notifications", tags=["notifications"])


@router.get("", response_model=list[schemas.NotificationOut])
def notifications(
    page: int = Query(1, ge=1, le=100000),
    db: Session = Depends(get_db), user: models.User = Depends(auth.require_student),
):
    return db.query(models.Notification).filter_by(user_id=user.id).order_by(
        models.Notification.id.desc()
    ).offset((page - 1) * 20).limit(20).all()


@router.patch("/{notification_id}", response_model=schemas.NotificationOut)
def mark_read(
    notification_id: int, db: Session = Depends(get_db), user: models.User = Depends(auth.require_student),
):
    notification = db.query(models.Notification).filter_by(user_id=user.id, id=notification_id).first()
    if not notification:
        raise HTTPException(404, "Notification not found")
    if notification.read_at is None:
        notification.read_at = models.utc_now()
        db.commit()
    return notification
