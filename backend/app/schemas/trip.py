"""
TripSync AI - Collaborative Trip, Membership & Preference Survey Schemas
"""

from datetime import date, datetime
from typing import Dict, List, Literal, Optional
from pydantic import BaseModel, Field, model_validator


TripStatusType = Literal["PLANNING", "CONFIRMED", "COMPLETED"]
MemberRoleType = Literal["OWNER", "EDITOR", "MEMBER", "VIEWER"]
PaceType = Literal["FAST", "MODERATE", "SLOW"]


class CategoryWeights(BaseModel):
    """5-dimensional Indian tourism thematic preference weights."""
    culture: float = Field(0.2, ge=0.0, le=1.0)
    nature: float = Field(0.2, ge=0.0, le=1.0)
    spiritual: float = Field(0.2, ge=0.0, le=1.0)
    adventure: float = Field(0.2, ge=0.0, le=1.0)
    urban: float = Field(0.2, ge=0.0, le=1.0)


class TripCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=255)
    description: Optional[str] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None

    @model_validator(mode="after")
    def validate_dates(self) -> "TripCreate":
        today = date.today()
        if self.start_date and self.start_date < today:
            raise ValueError("Start date cannot be in the past.")
        if self.end_date and self.end_date < today:
            raise ValueError("End date cannot be in the past.")
        if self.start_date and self.end_date and self.end_date < self.start_date:
            raise ValueError("End date must be on or after start date.")
        return self


class TripUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=3, max_length=255)
    description: Optional[str] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: Optional[TripStatusType] = None

    @model_validator(mode="after")
    def validate_dates(self) -> "TripUpdate":
        if self.start_date and self.end_date and self.end_date < self.start_date:
            raise ValueError("end_date must be greater than or equal to start_date")
        return self


class TripJoinRequest(BaseModel):
    invite_code: str = Field(..., min_length=4, max_length=32)


class TripMemberRoleUpdate(BaseModel):
    role: MemberRoleType


class TripMemberResponse(BaseModel):
    id: str
    trip_id: str
    user_id: str
    role: str
    joined_at: datetime
    user_full_name: Optional[str] = None
    user_email: Optional[str] = None

    class Config:
        from_attributes = True


class TripResponse(BaseModel):
    id: str
    title: str
    description: Optional[str] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    created_by: str
    invite_code: str
    status: str
    created_at: datetime
    updated_at: datetime
    member_count: int = 1
    user_role: Optional[str] = None

    class Config:
        from_attributes = True


class TripDetailResponse(TripResponse):
    members: List[TripMemberResponse] = []


class PreferenceSubmit(BaseModel):
    budget_min: float = Field(0.0, ge=0.0)
    budget_max: float = Field(50000.0, ge=0.0)
    pace_preference: PaceType = "MODERATE"
    category_weights: CategoryWeights = Field(default_factory=CategoryWeights)
    dietary_restrictions: Optional[str] = Field(None, max_length=255)

    @model_validator(mode="after")
    def validate_budget_range(self) -> "PreferenceSubmit":
        if self.budget_max < self.budget_min:
            raise ValueError("budget_max must be greater than or equal to budget_min")
        return self


class PreferenceResponse(BaseModel):
    id: str
    trip_id: str
    user_id: str
    budget_min: float
    budget_max: float
    pace_preference: str
    category_weights: Dict[str, float]
    dietary_restrictions: Optional[str] = None
    updated_at: datetime

    class Config:
        from_attributes = True


class GroupPreferenceSummary(BaseModel):
    trip_id: str
    total_members: int
    submitted_count: int
    completion_rate_pct: float
    avg_budget_min: float
    avg_budget_max: float
    dominant_pace: str
    avg_category_weights: Dict[str, float]
    member_preferences: List[PreferenceResponse]
