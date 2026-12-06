from datetime import timedelta
from uuid import uuid4

from . import models
from .scoring import DUPLICATE_THRESHOLD, score_priority, sequence_similarity

OPEN_STATUSES = (
    models.StatusEnum.pending, models.StatusEnum.acknowledged, models.StatusEnum.in_progress,
)


def generate_reference_code() -> str:
    return f"SWSC-{models.utc_now():%y%m}-{uuid4().hex[:12].upper()}"


def public_complaints(query):
    return query.filter(models.Complaint.is_restricted.is_(False),
                        models.Complaint.status != models.StatusEnum.withdrawn)


def find_possible_duplicate(db, title, description, category_id, exclude_id=None):
    recent = public_complaints(db.query(models.Complaint)).filter(
        models.Complaint.category_id == category_id,
        models.Complaint.status.in_(OPEN_STATUSES),
        models.Complaint.id != exclude_id,
    ).order_by(models.Complaint.created_at.desc(), models.Complaint.id.desc()).limit(50).all()
    text = f"{title} {description}"
    scored = [(sequence_similarity(text, f"{case.title} {case.description}"), case.id) for case in recent]
    ratio, match = max(scored, key=lambda pair: pair[0], default=(0.0, None))
    return (match, round(ratio * 100, 1)) if ratio >= DUPLICATE_THRESHOLD else (None, None)


def sla_hours_for_priority(priority: str) -> int:
    return {"critical": 24, "high": 72, "medium": 168, "low": 336}[priority]


def is_sla_breached(complaint: models.Complaint) -> bool:
    if complaint.status not in OPEN_STATUSES:
        return False
    deadline = complaint.created_at + timedelta(hours=sla_hours_for_priority(complaint.priority.value))
    return models.utc_now() > deadline
