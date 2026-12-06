"""Explicitly seed synthetic demonstration rows or provision a local administrator."""
import argparse
from datetime import timedelta
from getpass import getpass

from fastapi import HTTPException
from pydantic import ValidationError

from . import auth, models, schemas, utils
from .database import SessionLocal, lock_writes
from .initialize import initialize_database

DEMO_PASSWORD = "CampusVoice-Demo-2026"
DEMO_USERS = (
    ("Demo Administrator", "admin@swsc.example.com", "admin", None),
    ("Demo Facilities Officer", "facilities@swsc.example.com", "staff", "Facilities"),
    ("Demo Student Support Officer", "support@swsc.example.com", "staff", "Student Support"),
    ("Demo IT Officer", "it@swsc.example.com", "staff", "IT Services"),
    ("Demo Student One", "student1@swsc.example.com", "citizen", None),
    ("Demo Student Two", "student2@swsc.example.com", "citizen", None),
    ("Demo Student Three", "student3@swsc.example.com", "citizen", None),
)
DEMO_CASES = (
    ("Broken fan in SWSC Room B204", "The ceiling fan in Room B204 stalls during afternoon classes.",
     "Campus Facilities", "pending"),
    ("Loose handle on the library study room door", "The inner handle comes loose when students open the door.",
     "Library Services", "acknowledged"),
    ("Intermittent Wi-Fi in the computing lab", "The lab wireless connection disconnects every few minutes.",
     "IT and Connectivity", "in_progress"),
    ("Missing study chair in the library", "One seat is missing from the library group study table.",
     "Library Services", "pending"),
    ("Account portal fails to load in Lab 2", "The student portal times out on the lab computers.",
     "IT and Connectivity", "resolved"),
    ("Private advising appointment request", "Synthetic case for demonstrating the confidential student support queue.",
     "Student Welfare", "pending"),
)


def seed_demo():
    initialize_database()
    with SessionLocal() as db:
        lock_writes(db)
        if db.query(models.User.id).first() or db.query(models.Complaint.id).first():
            print("Accounts or complaints already exist. Demo seed skipped.")
            return

        password_hash = auth.hash_password(DEMO_PASSWORD)
        users = {}
        for name, email, role, department in DEMO_USERS:
            office = db.query(models.Department).filter_by(name=department).first() if department else None
            users[email] = models.User(name=name, email=email, role=models.RoleEnum(role),
                                       department_id=office.id if office else None, hashed_password=password_hash)
        db.add_all(users.values())
        db.flush()
        owner = users["student3@swsc.example.com"]
        other_students = [users[email] for email in ("student1@swsc.example.com", "student2@swsc.example.com")]

        for index, (title, description, category_name, status) in enumerate(DEMO_CASES):
            category = db.query(models.Category).filter_by(name=category_name).one()
            score, priority = utils.score_priority(f"{title} {description}", category.base_weight)
            now = models.utc_now()
            case = models.Complaint(
                reference_code=utils.generate_reference_code(), title=title, description=description,
                category_id=category.id, department_id=category.department_id, reporter_id=owner.id,
                priority=models.PriorityEnum(priority), priority_score=score, status=models.StatusEnum(status),
                is_restricted=category.department_ref.handles_restricted, is_anonymous=index == 5,
                created_at=now - timedelta(hours=index), updated_at=now,
                resolved_at=now if status == "resolved" else None,
            )
            db.add(case)
            db.flush()
            db.add(models.ComplaintUpdate(complaint_id=case.id, author_name="CampusVoice",
                                          message="Synthetic complaint received.", new_status=models.StatusEnum.pending))
            if status != "pending":
                transitions = ["acknowledged", "in_progress", "resolved"]
                for step in transitions[:transitions.index(status) + 1]:
                    db.add(models.ComplaintUpdate(complaint_id=case.id, author_name="Demo Officer",
                                                  message=f"Demo status recorded: {step.replace('_', ' ')}.",
                                                  new_status=models.StatusEnum(step)))
            if index in (1, 3):
                for value, voter in zip((1, 1) if index == 1 else (1, -1), other_students):
                    db.add(models.Vote(complaint_id=case.id, voter_id=voter.id, value=value))
        db.commit()
    print("Created 7 synthetic accounts and 6 synthetic complaints.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--demo", action="store_true")
    group.add_argument("--admin", metavar="EMAIL")
    args = parser.parse_args()
    if args.demo:
        seed_demo()
        return
    initialize_database()
    try:
        password = getpass("New administrator password: ")
        if password != getpass("Confirm password: "):
            parser.exit(1, "Passwords differ.\n")
        payload = schemas.UserCreate(name="CampusVoice Administrator", email=args.admin, password=password)
        with SessionLocal() as db:
            auth.create_user(db, payload, models.RoleEnum.admin)
    except (HTTPException, ValidationError):
        parser.exit(1, "Administrator was not created. Check the email and password or use a new account.\n")
    print("Administrator created.")


if __name__ == "__main__":
    main()
