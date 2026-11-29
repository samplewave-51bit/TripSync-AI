"""
TripSync AI Schemas Package
"""

from backend.app.schemas.health import DatabaseHealth, HealthResponse, MLEngineHealth, PingResponse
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
]
