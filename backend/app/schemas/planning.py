"""
TripSync AI - AI Recommendations, Voting, Budgeting & Itinerary Schemas
"""

from datetime import date, datetime
from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field

from backend.app.schemas.attraction import AttractionResponse


StrategyType = Literal["consensus", "nash", "borda", "least_misery"]
VoteTargetType = Literal["ATTRACTION", "DESTINATION"]
SplitMethodType = Literal["EQUAL", "CUSTOM"]


# --- AI Recommendations ---
class RecommendationGenerateRequest(BaseModel):
    strategy: StrategyType = "consensus"
    top_k: int = Field(10, ge=1, le=50)
    target_states: Optional[List[str]] = None
    target_cities: Optional[List[str]] = None
    target_zone: Optional[str] = None
    max_entrance_fee_inr: Optional[float] = Field(None, ge=0.0)
    exclude_weekly_off: Optional[str] = None
    max_duration_hrs: Optional[float] = Field(None, gt=0.0)
    min_rating: Optional[float] = Field(None, ge=0.0, le=5.0)


class RecommendationResponse(BaseModel):
    id: str
    trip_id: str
    attraction_id: str
    place_id: int
    name: str
    city: str
    state: str
    zone: str
    type: str
    rating: float
    entrance_fee_inr: float
    time_needed_hrs: float
    latitude: float
    longitude: float
    group_score: float
    lowest_member_score: float
    agreement_index: float
    rank: int
    explanation_breakdown: Dict[str, Any]
    generated_at: datetime


# --- Voting ---
class VoteSubmit(BaseModel):
    target_type: VoteTargetType = "ATTRACTION"
    target_id: str
    vote_value: int = Field(..., ge=-1, le=1)  # +1 upvote, -1 veto, 0 abstain


class VoteTally(BaseModel):
    target_type: str
    target_id: str
    upvotes: int
    downvotes: int
    net_score: int
    user_vote: Optional[int] = None


# --- Budget ---
class BudgetItemCreate(BaseModel):
    category: str = Field("Activities", min_length=2, max_length=100)
    title: str = Field(..., min_length=2, max_length=255)
    estimated_cost: float = Field(0.0, ge=0.0)
    actual_cost: float = Field(0.0, ge=0.0)
    split_method: SplitMethodType = "EQUAL"


class BudgetItemResponse(BaseModel):
    id: str
    trip_id: str
    created_by: Optional[str] = None
    category: str
    title: str
    estimated_cost: float
    actual_cost: float
    split_method: str
    created_at: datetime

    class Config:
        from_attributes = True


class BudgetSummaryResponse(BaseModel):
    trip_id: str
    member_count: int
    total_estimated: float
    total_actual: float
    per_person_estimated: float
    per_person_actual: float
    items: List[BudgetItemResponse]


# --- Itinerary ---
class ItineraryItemCreate(BaseModel):
    day_number: int = Field(..., ge=1, le=60)
    attraction_id: str
    date: Optional[date] = None
    start_time: Optional[str] = Field(None, max_length=10)
    end_time: Optional[str] = Field(None, max_length=10)
    sort_order: int = Field(0, ge=0)
    notes: Optional[str] = None


class ItineraryItemUpdate(BaseModel):
    day_number: Optional[int] = Field(None, ge=1, le=60)
    start_time: Optional[str] = Field(None, max_length=10)
    end_time: Optional[str] = Field(None, max_length=10)
    sort_order: Optional[int] = Field(None, ge=0)
    notes: Optional[str] = None


class ItineraryItemResponse(BaseModel):
    id: str
    itinerary_day_id: str
    attraction_id: str
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    sort_order: int
    notes: Optional[str] = None
    attraction: Optional[AttractionResponse] = None

    class Config:
        from_attributes = True


class ItineraryDayResponse(BaseModel):
    id: str
    trip_id: str
    day_number: int
    date: Optional[date] = None
    items: List[ItineraryItemResponse] = []

    class Config:
        from_attributes = True


# --- Automated Multi-Day Trip Plan Generator ---
class AutoPlanRequest(BaseModel):
    anchor_place_id: Optional[int] = Field(None, description="Chosen place_id from the 323 Indian locations")
    target_city: Optional[str] = None
    target_state: Optional[str] = None
    num_days: int = Field(3, ge=1, le=14)
    radius_km: float = Field(120.0, ge=10.0, le=500.0)
    strategy: StrategyType = "consensus"
    save_to_itinerary: bool = False


class PlannedStopResponse(BaseModel):
    place_id: int
    attraction_id: str
    name: str
    city: str
    state: str
    type: str
    rating: float
    entrance_fee_inr: float
    time_needed_hrs: float
    best_time_to_visit: str
    weekly_off: str
    latitude: float
    longitude: float
    distance_from_anchor_km: float
    ai_score: float
    start_time: str
    end_time: str


class PlannedDayResponse(BaseModel):
    day_number: int
    total_hours: float
    total_fee_inr: float
    stops: List[PlannedStopResponse]


class AutoPlanResponse(BaseModel):
    trip_id: str
    anchor_name: str
    anchor_city: str
    anchor_state: str
    num_days: int
    total_stops: int
    total_estimated_fee_inr: float
    saved_to_itinerary: bool
    days: List[PlannedDayResponse]
