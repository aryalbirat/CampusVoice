import re
from pathlib import Path
from typing import Literal
from uuid import uuid4

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from fastapi.responses import FileResponse, Response
from pydantic import ValidationError
from sqlalchemy import func, or_, select
from sqlalchemy.dialects.sqlite import insert
from sqlalchemy.orm import Session, joinedload

from .. import auth, models, schemas, utils
from ..database import UPLOAD_DIR, get_db, lock_writes
from ..initialize import SUPPORT
from ..scoring import wilson_score

router = APIRouter(prefix="/api/complaints", tags=["complaints"])
Status = models.StatusEnum
NEXT_STATUSES = {
    Status.pending: [Status.acknowledged, Status.rejected],
    Status.acknowledged: [Status.in_progress, Status.rejected],
    Status.in_progress: [Status.resolved, Status.rejected],
}
MAX_IMAGE_BYTES = 5 * 1024 * 1024

upvotes = select(func.count()).where(
    models.Vote.complaint_id == models.Complaint.id, models.Vote.value == 1
).correlate(models.Complaint).scalar_subquery()
downvotes = select(func.count()).where(
    models.Vote.complaint_id == models.Complaint.id, models.Vote.value == -1
).correlate(models.Complaint).scalar_subquery()
comment_count = select(func.count()).where(
    models.CommunityComment.complaint_id == models.Complaint.id,
    models.CommunityComment.hidden_at.is_(None),
).correlate(models.Complaint).scalar_subquery()


def category_out(category):
    result = schemas.CategoryOut.model_validate(category)
    result.requires_restricted = bool(category.department_ref and category.department_ref.handles_restricted)
    return result


def ownership(case, user):
    return user is not None and case.reporter_id == user.id


def handler(case, user):
    if user is None:
        return False
    if user.role == models.RoleEnum.admin:
        return True
    return (
        user.role == models.RoleEnum.staff and user.department_id is not None
        and case.department_id == user.department_id
        and (not case.is_restricted or user.department_ref.handles_restricted)
    )


def case_query(db):
    return db.query(models.Complaint, upvotes, downvotes, comment_count).options(
        joinedload(models.Complaint.category).joinedload(models.Category.department_ref),
        joinedload(models.Complaint.department_ref),
        joinedload(models.Complaint.reporter),
    )


def get_case(db, complaint_id, user):
    row = case_query(db).filter(models.Complaint.id == complaint_id).first()
    if not row:
        raise HTTPException(404, "Complaint not found")
    case = row[0]
    if (case.is_restricted or case.status == Status.withdrawn) and not (ownership(case, user) or handler(case, user)):
        raise HTTPException(404, "Complaint not found")
    return row


def to_summary(case, up, down, comments):
    return schemas.ComplaintOut(
        id=case.id, reference_code=case.reference_code, title=case.title, description=case.description,
        category=category_out(case.category) if case.category else None,
        reporter_name=None if case.is_anonymous else (case.reporter.name if case.reporter else case.reporter_name),
        location_text=case.location_text, status=case.status, priority=case.priority.value,
        priority_score=case.priority_score, upvotes=up, downvotes=down, wilson_score=wilson_score(up, down),
        is_anonymous=case.is_anonymous, is_restricted=case.is_restricted,
        assigned_department=case.department_ref.name if case.department_ref else case.assigned_department,
        created_at=case.created_at, updated_at=case.updated_at, resolved_at=case.resolved_at,
        is_overdue=utils.is_sla_breached(case),
        comment_count=comments if not case.is_restricted and case.status != Status.withdrawn else 0,
    )


def can_vote(case, user):
    return bool(user and user.role == models.RoleEnum.citizen and not ownership(case, user)
                and not case.is_restricted and case.status in utils.OPEN_STATUSES)


def to_detail(db, row, user):
    case, up, down, _ = row
    can_handle = handler(case, user)
    is_owner = ownership(case, user)
    private_view = can_handle or is_owner
    vote = db.get(models.Vote, (case.id, user.id)) if user and not case.is_restricted else None
    duplicate = None
    if private_view and not case.is_restricted and case.possible_duplicate_of:
        matched = utils.public_complaints(db.query(models.Complaint.id)).filter(
            models.Complaint.id == case.possible_duplicate_of
        ).first()
        duplicate = matched.id if matched else None
    return schemas.ComplaintDetailOut(
        **to_summary(*row).model_dump(), updates=case.updates if private_view else [],
        possible_duplicate_of=duplicate, duplicate_similarity=case.duplicate_similarity if duplicate else None,
        attachment_url=f"/api/complaints/{case.id}/attachment" if private_view and case.image_path else None,
        my_vote=vote.value if vote else None, can_vote=can_vote(case, user),
        can_edit=is_owner and case.status == Status.pending and not up and not down,
        can_withdraw=is_owner and case.status == Status.pending,
        allowed_statuses=NEXT_STATUSES.get(case.status, []) if can_handle else [],
        can_respond=can_handle and case.status in utils.OPEN_STATUSES,
        can_reassign=bool(user and user.role == models.RoleEnum.admin and case.status in utils.OPEN_STATUSES),
        department_id=case.department_id,
    )


def add_update(db, case, author, message, status=None, notify=None):
    db.add(models.ComplaintUpdate(complaint_id=case.id, author_name=author, message=message, new_status=status))
    if case.reporter_id and notify:
        db.add(models.Notification(user_id=case.reporter_id, complaint_id=case.id, message=notify))


def image_extension(content):
    if content.startswith(b"\x89PNG\r\n\x1a\n"):
        return ".png"
    if content.startswith(b"\xff\xd8\xff"):
        return ".jpg"
    return None


@router.get("/categories", response_model=list[schemas.CategoryOut])
def list_categories(db: Session = Depends(get_db)):
    categories = db.query(models.Category).options(joinedload(models.Category.department_ref))
    return [category_out(category) for category in categories.order_by(models.Category.name)]


@router.post("", response_model=schemas.ComplaintDetailOut, status_code=201)
def create_complaint(
    title: str = Form(..., max_length=160),
    description: str = Form(..., max_length=2000),
    category_id: int = Form(..., gt=0),
    location_text: str | None = Form(None, max_length=180),
    is_anonymous: bool = Form(False),
    is_restricted: bool = Form(False),
    image: UploadFile | None = File(None),
    db: Session = Depends(get_db),
    user: models.User = Depends(auth.require_student),
):
    try:
        payload = schemas.ComplaintEdit(title=title, description=description, location_text=location_text)
    except ValidationError:
        raise HTTPException(422, "Enter at least 5 characters for the title and 15 for the description") from None
    upload = None
    if image is not None:
        content = image.file.read(MAX_IMAGE_BYTES + 1)
        if len(content) > MAX_IMAGE_BYTES:
            raise HTTPException(413, "Attachment exceeds 5 MiB")
        ext = image_extension(content)
        expected_type = {".jpg": "image/jpeg", ".png": "image/png"}.get(ext)
        if not expected_type or expected_type != image.content_type:
            raise HTTPException(415, "Attach a PNG or JPEG image")
        upload = UPLOAD_DIR / f"{uuid4().hex}{ext}"

    lock_writes(db)
    auth.require_unchanged_session(db, user)
    category = db.get(models.Category, category_id)
    if not category or not category.department_ref:
        raise HTTPException(404, "Routable category not found")
    is_restricted = is_restricted or category.department_ref.handles_restricted
    department = category.department_ref
    if is_restricted and not department.handles_restricted:
        department = db.query(models.Department).filter_by(handles_restricted=True).order_by(models.Department.id).first()
        if not department:
            raise HTTPException(503, f"{SUPPORT} is unavailable")

    case = models.Complaint(
        **payload.model_dump(), reference_code=utils.generate_reference_code(), category_id=category.id,
        reporter_id=user.id, is_anonymous=is_anonymous, is_restricted=is_restricted,
        department_id=department.id, image_path=upload.name if upload else None,
    )
    rescore(db, case, category)
    db.add(case)
    wrote_upload = False
    try:
        db.flush()
        add_update(db, case, "CampusVoice",
                   f"Complaint received by {department.name}. Initial priority: {case.priority.value}.", Status.pending)
        db.flush()
        detail = to_detail(db, get_case(db, case.id, user), user)
        if upload:
            with upload.open("xb") as stream:
                wrote_upload = True
                stream.write(content)
        db.commit()
    except Exception:
        if wrote_upload:
            upload.unlink(missing_ok=True)
        raise
    return detail


def rescore(db, case, category):
    score, priority = utils.score_priority(f"{case.title} {case.description}", category.base_weight)
    case.priority_score, case.priority = score, models.PriorityEnum(priority)
    if not case.is_restricted:
        case.possible_duplicate_of, case.duplicate_similarity = utils.find_possible_duplicate(
            db, case.title, case.description, category.id, exclude_id=case.id
        )


def paginate(query, page, page_size):
    count = query.order_by(None).count()
    rows = query.offset((page - 1) * page_size).limit(page_size).all()
    return schemas.ComplaintListResponse(total=count, items=[to_summary(*row) for row in rows])


def search_cases(query, search):
    if not search or not (term := search.strip()):
        return query
    case = models.Complaint
    return query.filter(or_(
        case.title.icontains(term, autoescape=True), case.description.icontains(term, autoescape=True),
        case.reference_code.icontains(term, autoescape=True),
    ))


@router.get("", response_model=schemas.ComplaintListResponse)
def list_complaints(
    status_filter: Status | None = Query(None, alias="status"),
    category_id: int | None = Query(None, gt=0),
    priority: models.PriorityEnum | None = None,
    department: str | None = Query(None, max_length=100),
    search: str | None = Query(None, max_length=180),
    sort: Literal["priority", "newest", "oldest", "upvotes", "community"] = "priority",
    page: int = Query(1, ge=1, le=100000),
    page_size: int = Query(12, ge=1, le=100),
    db: Session = Depends(get_db),
):
    case = models.Complaint
    query = utils.public_complaints(case_query(db))
    if status_filter:
        query = query.filter(case.status == status_filter)
    if category_id:
        query = query.filter(case.category_id == category_id)
    if priority:
        query = query.filter(case.priority == priority)
    if department:
        query = query.filter(or_(
            case.department_ref.has(models.Department.name == department),
            (case.department_id.is_(None)) & (case.assigned_department == department),
        ))
    query = search_cases(query, search)
    orders = {
        "priority": (case.priority_score.desc(), case.created_at.desc(), case.id.desc()),
        "newest": (case.created_at.desc(), case.id.desc()),
        "oldest": (case.created_at.asc(), case.id.asc()),
        "community": (func.wilson_score(upvotes, downvotes).desc(), case.created_at.desc(), case.id.desc()),
        "upvotes": (upvotes.desc(), case.created_at.desc(), case.id.desc()),
    }
    return paginate(query.order_by(*orders[sort]), page, page_size)


@router.get("/mine", response_model=schemas.ComplaintListResponse)
def my_complaints(
    page: int = Query(1, ge=1, le=100000), page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db), user: models.User = Depends(auth.require_student),
):
    case = models.Complaint
    query = case_query(db).filter(case.reporter_id == user.id).order_by(case.created_at.desc(), case.id.desc())
    result = paginate(query, page, page_size)
    statuses = db.query(case.status, func.count()).filter(case.reporter_id == user.id).group_by(case.status)
    result.status_totals = {status.value: total for status, total in statuses}
    return result


@router.get("/queue", response_model=schemas.ComplaintListResponse)
def department_queue(
    status_filter: Status | None = Query(None, alias="status"),
    search: str | None = Query(None, max_length=180),
    sort: Literal["priority", "activity"] = "priority",
    page: int = Query(1, ge=1, le=100000), page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db), staff: models.User = Depends(auth.require_staff),
):
    case = models.Complaint
    query = case_query(db)
    if staff.role == models.RoleEnum.staff:
        query = query.filter(case.department_id == staff.department_id, case.department_id.is_not(None))
        if not staff.department_ref or not staff.department_ref.handles_restricted:
            query = query.filter(case.is_restricted.is_(False))
    if status_filter:
        query = query.filter(case.status == status_filter)
    order = (case.updated_at.desc(),) if sort == "activity" else (case.priority_score.desc(), case.created_at.desc())
    return paginate(search_cases(query, search).order_by(*order, case.id.desc()), page, page_size)


@router.get("/vote-state", response_model=dict[int, int | None])
def list_vote_state(
    ids: list[int] = Query(min_length=1, max_length=12),
    db: Session = Depends(get_db), student: models.User = Depends(auth.require_student),
):
    case = models.Complaint
    eligible = utils.public_complaints(db.query(case.id)).filter(
        case.id.in_(ids), case.status.in_(utils.OPEN_STATUSES),
        or_(case.reporter_id != student.id, case.reporter_id.is_(None)),
    )
    vote = models.Vote
    rows = eligible.add_columns(vote.value).outerjoin(
        vote, (vote.complaint_id == case.id) & (vote.voter_id == student.id),
    )
    return dict(rows.all())


@router.get("/{complaint_id}", response_model=schemas.ComplaintDetailOut)
def get_complaint(
    complaint_id: int, db: Session = Depends(get_db), user: models.User | None = Depends(auth.get_current_user),
):
    return to_detail(db, get_case(db, complaint_id, user), user)


def public_discussion_case(db, complaint_id):
    case = utils.public_complaints(db.query(models.Complaint)).filter_by(id=complaint_id).first()
    if not case:
        raise HTTPException(404, "Complaint not found")
    return case


@router.get("/{complaint_id}/discussion", response_model=schemas.CommunityDiscussionPage)
def list_discussion(
    complaint_id: int, page: int = Query(1, ge=1, le=100000), db: Session = Depends(get_db),
):
    public_discussion_case(db, complaint_id)
    comment = models.CommunityComment
    query = db.query(comment).filter_by(complaint_id=complaint_id, hidden_at=None)
    return schemas.CommunityDiscussionPage(total=query.count(), items=query.order_by(comment.id.desc())
                                           .offset((page - 1) * 20).limit(20).all())


@router.post("/{complaint_id}/discussion", response_model=schemas.CommunityCommentOut, status_code=201)
def post_discussion_comment(
    complaint_id: int, payload: schemas.CommunityCommentCreate,
    db: Session = Depends(get_db), user: models.User = Depends(auth.require_student),
):
    lock_writes(db)
    auth.require_unchanged_session(db, user)
    case = public_discussion_case(db, complaint_id)
    if case.status not in utils.OPEN_STATUSES:
        raise HTTPException(409, "Discussion is read-only after a complaint closes")
    anonymous = payload.is_anonymous or (case.is_anonymous and ownership(case, user))
    comment = models.CommunityComment(complaint_id=case.id, author_id=user.id, message=payload.message,
                                      display_name="Anonymous student" if anonymous else user.name)
    db.add(comment)
    db.commit()
    return comment


@router.get("/{complaint_id}/attachment")
def complaint_attachment(
    complaint_id: int, db: Session = Depends(get_db), user: models.User = Depends(auth.require_user),
):
    case = get_case(db, complaint_id, user)[0]
    if not case.image_path or not (ownership(case, user) or handler(case, user)):
        raise HTTPException(404, "Attachment not found")
    filename = Path(case.image_path).name
    if not re.fullmatch(r"[a-f0-9]{32}\.(?:png|jpe?g)", filename, re.IGNORECASE):
        raise HTTPException(404, "Attachment not found")
    path = UPLOAD_DIR / filename
    if path.is_symlink() or not path.is_file():
        raise HTTPException(404, "Attachment not found")
    with path.open("rb") as stream:
        if not image_extension(stream.read(8)):
            raise HTTPException(404, "Attachment not found")
    return FileResponse(path, filename=filename, media_type="application/octet-stream")


@router.patch("/{complaint_id}", response_model=schemas.ComplaintDetailOut)
def edit_complaint(
    complaint_id: int, payload: schemas.ComplaintEdit,
    db: Session = Depends(get_db), user: models.User = Depends(auth.require_student),
):
    lock_writes(db)
    auth.require_unchanged_session(db, user)
    case, up, down, _ = get_case(db, complaint_id, user)
    if not ownership(case, user):
        raise HTTPException(404, "Complaint not found")
    if case.status != Status.pending or up or down:
        raise HTTPException(409, "Only pending complaints without votes can be edited")
    for key, value in payload.model_dump().items():
        setattr(case, key, value)
    rescore(db, case, case.category)
    add_update(db, case, "CampusVoice", "The reporter edited the complaint.")
    db.commit()
    return to_detail(db, get_case(db, complaint_id, user), user)


@router.delete("/{complaint_id}", status_code=204)
def withdraw_complaint(
    complaint_id: int, db: Session = Depends(get_db), user: models.User = Depends(auth.require_student),
):
    lock_writes(db)
    auth.require_unchanged_session(db, user)
    case = get_case(db, complaint_id, user)[0]
    if not ownership(case, user):
        raise HTTPException(404, "Complaint not found")
    if case.status != Status.pending:
        raise HTTPException(409, "Only pending complaints can be withdrawn")
    case.status = Status.withdrawn
    add_update(db, case, "CampusVoice", "The reporter withdrew the complaint.", Status.withdrawn)
    db.commit()
    return Response(status_code=204)


def change_vote(db, user, complaint_id, value):
    lock_writes(db)
    auth.require_unchanged_session(db, user)
    case = get_case(db, complaint_id, user)[0]
    if not can_vote(case, user):
        raise HTTPException(403, "This complaint is not eligible for your vote")
    if value is None:
        db.query(models.Vote).filter_by(complaint_id=case.id, voter_id=user.id).delete()
    else:
        db.execute(insert(models.Vote).values(
            complaint_id=case.id, voter_id=user.id, value=value
        ).on_conflict_do_update(index_elements=["complaint_id", "voter_id"], set_={"value": value}))
    db.commit()
    return to_detail(db, get_case(db, complaint_id, user), user)


@router.put("/{complaint_id}/vote", response_model=schemas.ComplaintDetailOut)
def set_vote(
    complaint_id: int, payload: schemas.VotePayload,
    db: Session = Depends(get_db), user: models.User = Depends(auth.require_student),
):
    return change_vote(db, user, complaint_id, payload.value)


@router.delete("/{complaint_id}/vote", response_model=schemas.ComplaintDetailOut)
def remove_vote(
    complaint_id: int, db: Session = Depends(get_db), user: models.User = Depends(auth.require_student),
):
    return change_vote(db, user, complaint_id, None)


def get_managed_case(db, complaint_id, staff):
    lock_writes(db)
    db.refresh(staff)
    case = get_case(db, complaint_id, staff)[0]
    if not handler(case, staff):
        raise HTTPException(403, "This complaint is assigned to another department")
    return case


@router.patch("/{complaint_id}/status", response_model=schemas.ComplaintDetailOut)
def update_status(
    complaint_id: int, payload: schemas.StatusUpdatePayload,
    db: Session = Depends(get_db), staff: models.User = Depends(auth.require_staff),
):
    case = get_managed_case(db, complaint_id, staff)
    if payload.status not in NEXT_STATUSES.get(case.status, []):
        raise HTTPException(409, "That status transition is not allowed")
    case.status = payload.status
    if payload.status == Status.resolved:
        case.resolved_at = models.utc_now()
    status_name = payload.status.value.replace("_", " ").title()
    add_update(db, case, staff.name, payload.message or f"Status changed to {status_name}.",
               case.status, f"Complaint status changed to {status_name}.")
    db.commit()
    return to_detail(db, get_case(db, complaint_id, staff), staff)


@router.post("/{complaint_id}/comment", response_model=schemas.ComplaintDetailOut)
def add_comment(
    complaint_id: int, payload: schemas.ComplaintUpdateCreate,
    db: Session = Depends(get_db), staff: models.User = Depends(auth.require_staff),
):
    case = get_managed_case(db, complaint_id, staff)
    if case.status not in utils.OPEN_STATUSES:
        raise HTTPException(409, "This complaint is closed")
    add_update(db, case, staff.name, payload.message, notify="An official response was added.")
    db.commit()
    return to_detail(db, get_case(db, complaint_id, staff), staff)


@router.patch("/{complaint_id}/assignment", response_model=schemas.ComplaintDetailOut)
def reassign_complaint(
    complaint_id: int, payload: schemas.DepartmentAssignment,
    db: Session = Depends(get_db), admin: models.User = Depends(auth.require_admin),
):
    case = get_managed_case(db, complaint_id, admin)
    department = db.get(models.Department, payload.department_id)
    if not department:
        raise HTTPException(404, "Department not found")
    if case.status not in utils.OPEN_STATUSES or department.handles_restricted != case.is_restricted:
        raise HTTPException(409, "Department is ineligible for this complaint")
    if case.department_id != department.id:
        case.department_id = department.id
        add_update(db, case, admin.name, f"Reassigned to {department.name}.", notify="Your complaint was reassigned.")
        db.commit()
    return to_detail(db, get_case(db, complaint_id, admin), admin)
