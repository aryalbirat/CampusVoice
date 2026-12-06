from collections import Counter, defaultdict
from datetime import timedelta

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session, joinedload

from .. import auth, models, schemas, utils
from ..database import get_db

router = APIRouter(prefix="/api/analytics", tags=["analytics"])


@router.get("/public")
def public_totals(db: Session = Depends(get_db)):
    case = models.Complaint
    office = models.Department
    complaints = utils.public_complaints(db.query(case.status, office.name, case.assigned_department)
                                         .outerjoin(office, office.id == case.department_id)).all()
    by_status = Counter(status for status, _, _ in complaints)
    departments = {name or legacy for _, name, legacy in complaints if name or legacy}
    return {
        "total_complaints": len(complaints),
        "resolved": by_status["resolved"],
        "in_progress": by_status["in_progress"],
        "pending": by_status["pending"],
        "departments": sorted(departments, key=str.casefold),
    }


@router.get("", response_model=schemas.AnalyticsOut)
def get_analytics(db: Session = Depends(get_db), staff: models.User = Depends(auth.require_staff)):
    query = utils.public_complaints(db.query(models.Complaint)).options(
        joinedload(models.Complaint.category), joinedload(models.Complaint.department_ref)
    )
    if staff.role == models.RoleEnum.staff:
        query = query.filter(models.Complaint.department_id == staff.department_id,
                             models.Complaint.department_id.is_not(None))
    complaints = query.all()

    by_status = Counter(case.status.value for case in complaints)
    by_priority = Counter(case.priority.value for case in complaints)
    by_category = Counter(case.category.name if case.category else "Uncategorized" for case in complaints)
    by_department = Counter()
    resolved_by_department = Counter()
    hours_by_department = defaultdict(list)
    for case in complaints:
        name = case.department_ref.name if case.department_ref else "Unassigned"
        by_department[name] += 1
        if case.status == models.StatusEnum.resolved:
            resolved_by_department[name] += 1
            if case.resolved_at:
                hours_by_department[name].append((case.resolved_at - case.created_at).total_seconds() / 3600)
    resolution_hours = [elapsed for group in hours_by_department.values() for elapsed in group]
    department_performance = {
        name: schemas.DepartmentPerformance(total=total, resolved=resolved_by_department[name],
                                            avg_resolution_hours=average(hours_by_department[name]))
        for name, total in by_department.items()
    }
    filed = Counter(case.created_at.date() for case in complaints)
    resolved = Counter(case.resolved_at.date() for case in complaints if case.resolved_at)
    today = models.utc_now().date()
    trend_days = [today - timedelta(days=offset) for offset in range(13, -1, -1)]

    return schemas.AnalyticsOut(
        total_complaints=len(complaints),
        resolved=by_status["resolved"],
        pending=by_status["pending"],
        in_progress=by_status["in_progress"],
        rejected=by_status["rejected"],
        avg_resolution_hours=average(resolution_hours),
        by_category=by_category,
        by_department=by_department,
        department_performance=department_performance,
        by_priority=by_priority,
        by_status=by_status,
        trend_last_14_days=[{"date": day.isoformat(), "filed": filed[day], "resolved": resolved[day]}
                            for day in trend_days],
        sla_breaches=sum(utils.is_sla_breached(case) for case in complaints),
    )


def average(hours):
    return round(sum(hours) / len(hours), 1) if hours else None
