"""
TripSync AI - Indian Tourism Attraction & Destination Schemas
"""

from typing import Dict, List, Optional
from pydantic import BaseModel


class AttractionResponse(BaseModel):
    id: str
    place_id: int
    destination_id: Optional[str] = None
    name: str
    city: str
    state: str
    zone: str
    type: str
    rating: float
    entrance_fee_inr: float
    time_needed_hrs: float
    reviews_lakhs: float
    weekly_off: str
    latitude: float
    longitude: float
    significance: Optional[str] = None
    dslr_allowed: bool
    best_time_to_visit: str
    budget_tier: str
    macro_category: str
    thematic_vectors: Dict[str, float]

    class Config:
        from_attributes = True


class AttractionFilterOptions(BaseModel):
    states: List[str]
    cities: List[str] = []
    zones: List[str]
    types: List[str]
    total_attractions: int


class AttractionRichDetails(AttractionResponse):
    summary: str
    images: List[str] = []
    crowd_and_timing_tip: str
    map_url: str
