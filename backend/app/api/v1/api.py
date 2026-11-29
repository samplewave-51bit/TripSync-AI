"""
TripSync AI - API v1 Router Aggregator
"""

from fastapi import APIRouter
from backend.app.api.v1.endpoints import attractions, auth, health, planning, trips

api_router = APIRouter()
api_router.include_router(health.router, tags=["Health & Diagnostics"])
api_router.include_router(auth.router, prefix="/auth", tags=["Authentication & User Identity"])
api_router.include_router(attractions.router, prefix="/attractions", tags=["Indian Tourism Catalog"])
api_router.include_router(trips.router, prefix="/trips", tags=["Collaborative Trips & Preferences"])
api_router.include_router(planning.router, prefix="/trips", tags=["AI Recommendations, Voting, Budget & Itinerary"])
