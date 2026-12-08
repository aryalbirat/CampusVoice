import enum
from datetime import datetime, timezone

from sqlalchemy import Boolean, CheckConstraint, Column, DateTime, Enum, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from .database import Base


def utc_now():
    return datetime.now(timezone.utc).replace(tzinfo=None)


class RoleEnum(str, enum.Enum):
    citizen = "citizen"  # Existing databases use this value for student accounts.
    staff = "staff"
    admin = "admin"


class StatusEnum(str, enum.Enum):
    pending = "pending"
    acknowledged = "acknowledged"
    in_progress = "in_progress"
    resolved = "resolved"
    rejected = "rejected"
    withdrawn = "withdrawn"


class PriorityEnum(str, enum.Enum):
    low = "low"
    medium = "medium"
    high = "high"
    critical = "critical"


class Department(Base):
    __tablename__ = "departments"
    id = Column(Integer, primary_key=True)
    name = Column(String(100, collation="NOCASE"), unique=True, nullable=False)
    handles_restricted = Column(Boolean, nullable=False, default=False)


class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(Enum(RoleEnum), nullable=False, default=RoleEnum.citizen)
    department = Column(String, nullable=True)  # Legacy label retained during migration.
    department_id = Column(Integer, ForeignKey("departments.id"), index=True)
    is_active = Column(Boolean, nullable=False, default=True, server_default="1")
    session_version = Column(Integer, nullable=False, default=0, server_default="0")
    created_at = Column(DateTime, default=utc_now)

    department_ref = relationship("Department")
    study_profile = relationship("StudyProfile", uselist=False, cascade="all, delete-orphan")
    complaints = relationship("Complaint", back_populates="reporter", foreign_keys="Complaint.reporter_id")

    @property
    def department_name(self):
        return self.department_ref.name if self.department_ref else None


class Category(Base):
    __tablename__ = "categories"
    __table_args__ = (CheckConstraint("base_weight BETWEEN 0 AND 100"),)
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, nullable=False)
    icon = Column(String, default="alert-circle")
    base_weight = Column(Integer, nullable=False, default=40)
    department = Column(String, default="General Services")
    department_id = Column(Integer, ForeignKey("departments.id"), nullable=False)

    department_ref = relationship("Department")

    @property
    def department_name(self):
        return self.department_ref.name if self.department_ref else self.department


class StudyProfile(Base):
    __tablename__ = "study_profiles"
    __table_args__ = (
        CheckConstraint("semester BETWEEN 1 AND 8"),
        CheckConstraint("academic_year BETWEEN 1 AND 4"),
        CheckConstraint("programme IN ('BCA', 'BBM', 'BBS', 'BSW', 'Other')"),
    )
    user_id = Column(Integer, ForeignKey("users.id"), primary_key=True)
    programme = Column(String(10))
    semester = Column(Integer)
    academic_year = Column(Integer)


class Complaint(Base):
    __tablename__ = "complaints"
    id = Column(Integer, primary_key=True, index=True)
    reference_code = Column(String, unique=True, index=True, nullable=False)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    category_id = Column(Integer, ForeignKey("categories.id"), nullable=False)
    reporter_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    reporter_name = Column(String, nullable=True)  # Legacy reporter text.
    location_text = Column(String, nullable=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    image_path = Column(String, nullable=True)
    status = Column(Enum(StatusEnum), nullable=False, default=StatusEnum.pending)
    priority = Column(Enum(PriorityEnum), nullable=False, default=PriorityEnum.medium)
    priority_score = Column(Integer, nullable=False, default=40)
    upvotes = Column(Integer, default=0)  # Historical IP-based counter, retained for compatibility.
    is_anonymous = Column(Boolean, nullable=False, default=False)
    is_restricted = Column(Boolean, nullable=False, default=False, server_default="0", index=True)
    possible_duplicate_of = Column(Integer, ForeignKey("complaints.id"), nullable=True)
    duplicate_similarity = Column(Float)
    assigned_department = Column(String, nullable=True)
    department_id = Column(Integer, ForeignKey("departments.id"), index=True)
    created_at = Column(DateTime, default=utc_now)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now)
    resolved_at = Column(DateTime, nullable=True)

    reporter = relationship("User", back_populates="complaints", foreign_keys=[reporter_id])
    category = relationship("Category")
    department_ref = relationship("Department")
    updates = relationship("ComplaintUpdate", back_populates="complaint", cascade="all, delete-orphan",
                           order_by="ComplaintUpdate.id")


class ComplaintUpdate(Base):
    __tablename__ = "complaint_updates"
    id = Column(Integer, primary_key=True, index=True)
    complaint_id = Column(Integer, ForeignKey("complaints.id"), nullable=False, index=True)
    author_name = Column(String, default="System")
    message = Column(Text, nullable=False)
    new_status = Column(Enum(StatusEnum), nullable=True)
    created_at = Column(DateTime, default=utc_now)

    complaint = relationship("Complaint", back_populates="updates")


class CommunityComment(Base):
    __tablename__ = "community_comments"
    __table_args__ = (CheckConstraint("length(message) BETWEEN 1 AND 1500"),)
    id = Column(Integer, primary_key=True)
    complaint_id = Column(Integer, ForeignKey("complaints.id"), nullable=False, index=True)
    author_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    display_name = Column(String, nullable=False)
    message = Column(Text, nullable=False)
    created_at = Column(DateTime, nullable=False, default=utc_now)
    hidden_at = Column(DateTime)
    moderated_at = Column(DateTime)
    moderator_id = Column(Integer, ForeignKey("users.id"))


class Upvote(Base):
    __tablename__ = "upvotes"
    id = Column(Integer, primary_key=True, index=True)
    complaint_id = Column(Integer, ForeignKey("complaints.id"))
    voter_fingerprint = Column(String, index=True)


class Vote(Base):
    __tablename__ = "votes"
    __table_args__ = (CheckConstraint("value IN (-1, 1)"),)
    complaint_id = Column(Integer, ForeignKey("complaints.id"), primary_key=True)
    voter_id = Column(Integer, ForeignKey("users.id"), primary_key=True)
    value = Column(Integer, nullable=False)


class Notification(Base):
    __tablename__ = "notifications"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    complaint_id = Column(Integer, ForeignKey("complaints.id"), nullable=False)
    message = Column(String, nullable=False)
    created_at = Column(DateTime, nullable=False, default=utc_now)
    read_at = Column(DateTime)
