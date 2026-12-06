from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .. import auth, models, schemas, utils
from ..database import get_db, lock_writes

router = APIRouter(prefix="/api/admin", tags=["administration"], dependencies=[Depends(auth.require_admin)])


@router.get("/departments", response_model=list[schemas.DepartmentOut])
def departments(db: Session = Depends(get_db)):
    return db.query(models.Department).order_by(models.Department.name).all()


def save_department(db, department, payload):
    department.name = payload.name
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Department name already exists") from None
    return department


@router.post("/departments", response_model=schemas.DepartmentOut, status_code=201)
def create_department(payload: schemas.DepartmentCreate, db: Session = Depends(get_db)):
    department = models.Department()
    db.add(department)
    return save_department(db, department, payload)


def get_department(db, department_id):
    department = db.get(models.Department, department_id)
    if not department:
        raise HTTPException(404, "Department not found")
    return department


@router.patch("/departments/{department_id}", response_model=schemas.DepartmentOut)
def rename_department(department_id: int, payload: schemas.DepartmentCreate, db: Session = Depends(get_db)):
    return save_department(db, get_department(db, department_id), payload)


@router.get("/staff", response_model=list[schemas.UserOut])
def staff_members(db: Session = Depends(get_db)):
    return db.query(models.User).filter_by(role=models.RoleEnum.staff).order_by(models.User.name, models.User.id).all()


@router.post("/staff", response_model=schemas.UserOut, status_code=201)
def create_staff(payload: schemas.StaffCreate, db: Session = Depends(get_db)):
    department = get_department(db, payload.department_id)
    return auth.create_user(db, payload, models.RoleEnum.staff, department.id)


@router.patch("/staff/{user_id}", response_model=schemas.UserOut)
def assign_staff(user_id: int, payload: schemas.DepartmentAssignment, db: Session = Depends(get_db)):
    staff = db.query(models.User).filter_by(id=user_id, role=models.RoleEnum.staff).first()
    if not staff:
        raise HTTPException(404, "Staff account not found")
    staff.department_id = get_department(db, payload.department_id).id
    db.commit()
    return staff


@router.get("/students", response_model=schemas.StudentDirectoryPage)
def student_directory(
    search: str | None = Query(None, max_length=180), page: int = Query(1, ge=1, le=100000),
    db: Session = Depends(get_db),
):
    user = models.User
    query = db.query(user).filter_by(role=models.RoleEnum.citizen)
    if search and (term := search.strip()):
        query = query.filter(or_(user.name.icontains(term, autoescape=True), user.email.icontains(term, autoescape=True)))
    return schemas.StudentDirectoryPage(total=query.count(), items=query.order_by(user.name, user.id)
                                        .offset((page - 1) * 20).limit(20).all())


@router.patch("/students/{user_id}/access", response_model=schemas.StudentDirectoryEntry)
def set_student_access(user_id: int, payload: schemas.AccountAccess, db: Session = Depends(get_db)):
    lock_writes(db)
    student = db.query(models.User).filter_by(id=user_id, role=models.RoleEnum.citizen).first()
    if not student:
        raise HTTPException(404, "Student account not found")
    if student.is_active != payload.is_active:
        student.is_active = payload.is_active
        student.session_version += 1
        db.commit()
    return student


def moderatable_comments(db):
    comment = models.CommunityComment
    case = models.Complaint
    return utils.public_complaints(db.query(comment, case).join(case, case.id == comment.complaint_id))


def moderation_comment_out(comment, case):
    return schemas.ModerationCommentOut(
        **schemas.CommunityCommentOut.model_validate(comment).model_dump(), hidden=comment.hidden_at is not None,
        complaint_id=case.id, complaint_title=case.title, reference_code=case.reference_code,
        moderated_at=comment.moderated_at,
    )


@router.get("/comments", response_model=schemas.ModerationCommentPage)
def moderation_queue(
    state: Literal["published", "hidden"] = "published", page: int = Query(1, ge=1, le=100000),
    db: Session = Depends(get_db),
):
    comment = models.CommunityComment
    query = moderatable_comments(db).filter(comment.hidden_at.is_(None) if state == "published"
                                           else comment.hidden_at.is_not(None))
    rows = query.order_by(comment.id.desc()).offset((page - 1) * 20).limit(20).all()
    return schemas.ModerationCommentPage(total=query.count(),
                                         items=[moderation_comment_out(*row) for row in rows])


@router.patch("/comments/{comment_id}", response_model=schemas.ModerationCommentOut)
def moderate_comment(
    comment_id: int, payload: schemas.CommentVisibility, db: Session = Depends(get_db),
    admin: models.User = Depends(auth.require_admin),
):
    lock_writes(db)
    row = moderatable_comments(db).filter(models.CommunityComment.id == comment_id).first()
    if not row:
        raise HTTPException(404, "Community comment not found")
    comment, case = row
    if (comment.hidden_at is not None) != payload.hidden:
        now = models.utc_now()
        comment.hidden_at = now if payload.hidden else None
        comment.moderated_at = now
        comment.moderator_id = admin.id
        db.commit()
    return moderation_comment_out(comment, case)
