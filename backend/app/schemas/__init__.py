"""
TripSync AI Schemas Package
"""

from backend.app.schemas.attraction import AttractionFilterOptions, AttractionResponse
from backend.app.schemas.health import DatabaseHealth, HealthResponse, MLEngineHealth, PingResponse
from backend.app.schemas.planning import (
    BudgetItemCreate,
    BudgetItemResponse,
    BudgetSummaryResponse,
    ItineraryDayResponse,
    ItineraryItemCreate,
    ItineraryItemResponse,
    RecommendationGenerateRequest,
    RecommendationResponse,
    VoteSubmit,
    VoteTally,
)
from backend.app.schemas.trip import (
    CategoryWeights,
    GroupPreferenceSummary,
    PreferenceResponse,
    PreferenceSubmit,
    TripCreate,
    TripDetailResponse,
    TripJoinRequest,
    TripMemberResponse,
    TripMemberRoleUpdate,
    TripResponse,
    TripUpdate,
)
from backend.app.schemas.user import Token, TokenPayload, UserBase, UserCreate, UserLogin, UserResponse, UserUpdate

__all__ = [
    "AttractionFilterOptions",
    "AttractionResponse",
    "DatabaseHealth",
    "HealthResponse",
    "MLEngineHealth",
    "PingResponse",
    "UserBase",
    "UserCreate",
    "UserLogin",
    "UserResponse",
    "UserUpdate",
    "Token",
    "TokenPayload",
    "CategoryWeights",
    "TripCreate",
    "TripUpdate",
    "TripJoinRequest",
    "TripMemberRoleUpdate",
    "TripMemberResponse",
    "TripResponse",
    "TripDetailResponse",
    "PreferenceSubmit",
    "PreferenceResponse",
    "GroupPreferenceSummary",
    "RecommendationGenerateRequest",
    "RecommendationResponse",
    "VoteSubmit",
    "VoteTally",
    "BudgetItemCreate",
    "BudgetItemResponse",
    "BudgetSummaryResponse",
    "ItineraryItemCreate",
    "ItineraryItemResponse",
    "ItineraryDayResponse",
]
