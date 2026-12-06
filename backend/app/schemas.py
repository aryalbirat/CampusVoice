from datetime import datetime, timezone
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, StrictBool, StringConstraints, field_validator

from .models import StatusEnum

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=100)]
Title = Annotated[str, StringConstraints(strip_whitespace=True, min_length=5, max_length=160)]
Description = Annotated[str, StringConstraints(strip_whitespace=True, min_length=15, max_length=2000)]
Location = Annotated[str, StringConstraints(strip_whitespace=True, max_length=180)]
Message = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=1500)]


class UserLogin(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=72)

    @field_validator("password")
    @classmethod
    def bcrypt_input(cls, password):
        if len(password.encode("utf-8")) > 72 or "\0" in password:
            raise ValueError("Password exceeds bcrypt's input constraints")
        return password


class UserCreate(UserLogin):
    model_config = ConfigDict(extra="forbid")
    name: Name
    password: str = Field(min_length=10, max_length=72)


class StudyProfileValues(BaseModel):
    model_config = ConfigDict(from_attributes=True, extra="forbid")
    programme: Literal["BCA", "BBM", "BBS", "BSW", "Other"] | None = None
    semester: int | None = Field(default=None, ge=1, le=8, strict=True)
    academic_year: int | None = Field(default=None, ge=1, le=4, strict=True)


class StudentRegistration(UserCreate):
    study_profile: StudyProfileValues | None = None


class DepartmentAssignment(BaseModel):
    department_id: int = Field(gt=0)


class StaffCreate(UserCreate, DepartmentAssignment):
    pass


class DepartmentCreate(BaseModel):
    name: Name


class DepartmentOut(DepartmentCreate):
    model_config = ConfigDict(from_attributes=True)
    id: int
    handles_restricted: bool


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    email: str
    role: str
    department: str | None = Field(default=None, validation_alias="department_name")
    department_id: int | None = None


class SessionUserOut(UserOut):
    study_profile: StudyProfileValues | None = None


class AccountAccess(BaseModel):
    model_config = ConfigDict(extra="forbid")
    is_active: StrictBool


class StudentDirectoryEntry(UserOut, AccountAccess):
    pass


class StudentDirectoryPage(BaseModel):
    items: list[StudentDirectoryEntry]
    total: int


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: SessionUserOut


class CategoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)
    id: int
    name: str
    icon: str
    base_weight: int
    department: str = Field(validation_alias="department_name")
    requires_restricted: bool = False


def utc_timestamp(value: datetime | None):
    return value.replace(tzinfo=timezone.utc) if value and value.tzinfo is None else value


class ComplaintUpdateOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    author_name: str
    message: str
    new_status: StatusEnum | None
    created_at: datetime

    _utc = field_validator("created_at")(utc_timestamp)


class ComplaintUpdateCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    message: Message


class CommunityCommentCreate(ComplaintUpdateCreate):
    is_anonymous: StrictBool = True


class CommunityCommentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    display_name: str
    message: str
    created_at: datetime

    _utc = field_validator("created_at")(utc_timestamp)


class CommunityDiscussionPage(BaseModel):
    items: list[CommunityCommentOut]
    total: int


class CommentVisibility(BaseModel):
    model_config = ConfigDict(extra="forbid")
    hidden: StrictBool


class ModerationCommentOut(CommunityCommentOut, CommentVisibility):
    complaint_id: int
    complaint_title: str
    reference_code: str
    moderated_at: datetime | None

    _moderated_utc = field_validator("moderated_at")(utc_timestamp)


class ModerationCommentPage(BaseModel):
    items: list[ModerationCommentOut]
    total: int


class ComplaintEdit(BaseModel):
    model_config = ConfigDict(extra="forbid")
    title: Title
    description: Description
    location_text: Location | None = None


class ComplaintOut(BaseModel):
    id: int
    reference_code: str
    title: str
    description: str
    location_text: str | None
    category: CategoryOut | None = None
    reporter_name: str | None = None
    status: StatusEnum
    priority: str
    priority_score: int
    upvotes: int
    downvotes: int
    wilson_score: float
    is_anonymous: bool
    is_restricted: bool
    assigned_department: str | None = None
    created_at: datetime
    updated_at: datetime
    resolved_at: datetime | None
    is_overdue: bool = False
    comment_count: int = 0

    _utc = field_validator("created_at", "updated_at", "resolved_at")(utc_timestamp)


class ComplaintDetailOut(ComplaintOut):
    updates: list[ComplaintUpdateOut]
    possible_duplicate_of: int | None = None
    duplicate_similarity: float | None = None
    attachment_url: str | None = None
    my_vote: int | None = None
    can_vote: bool
    can_edit: bool
    can_withdraw: bool
    allowed_statuses: list[StatusEnum]
    can_respond: bool
    can_reassign: bool
    department_id: int | None = None


class ComplaintListResponse(BaseModel):
    total: int
    items: list[ComplaintOut]
    status_totals: dict[str, int] | None = None


class StatusUpdatePayload(BaseModel):
    model_config = ConfigDict(extra="forbid")
    status: StatusEnum
    message: Message | None = None


class VotePayload(BaseModel):
    model_config = ConfigDict(extra="forbid")
    value: Literal[-1, 1]

    @field_validator("value", mode="before")
    @classmethod
    def require_integer(cls, value):
        if type(value) is not int:
            raise ValueError("Vote must be the integer 1 or -1")
        return value


class NotificationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    complaint_id: int
    message: str
    created_at: datetime
    read_at: datetime | None

    _utc = field_validator("created_at", "read_at")(utc_timestamp)


class DepartmentPerformance(BaseModel):
    total: int
    resolved: int
    avg_resolution_hours: float | None


class AnalyticsOut(BaseModel):
    total_complaints: int
    resolved: int
    pending: int
    in_progress: int
    rejected: int
    avg_resolution_hours: float | None
    by_category: dict[str, int]
    by_priority: dict[str, int]
    by_status: dict[str, int]
    by_department: dict[str, int]
    department_performance: dict[str, DepartmentPerformance]
    trend_last_14_days: list[dict]
    sla_breaches: int
