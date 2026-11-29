"""
TripSync AI - Indian Tourism Attraction Catalog Endpoints
"""

from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from backend.app.core.database import get_db
from backend.app.crud.crud_attraction import attraction as crud_attraction
from backend.app.models.destination import Attraction
from backend.app.schemas.attraction import AttractionFilterOptions, AttractionResponse

router = APIRouter()


@router.get("", response_model=List[AttractionResponse], summary="Search and filter Indian attractions")
def list_attractions(
    *,
    db: Session = Depends(get_db),
    query: Optional[str] = Query(None, description="Keyword search on name, city, or type"),
    state: Optional[str] = Query(None, description="Filter by Indian state"),
    city: Optional[str] = Query(None, description="Filter by city"),
    zone: Optional[str] = Query(None, description="Filter by Indian zone (Northern, Southern, etc.)"),
    type_: Optional[str] = Query(None, alias="type", description="Filter by attraction type"),
    max_fee: Optional[float] = Query(None, ge=0.0, description="Maximum entrance fee in INR"),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=350),
) -> Any:
    """Retrieves Indian tourist attractions matching optional search and filter criteria."""
    items = crud_attraction.search_attractions(
        db,
        query=query,
        state=state,
        city=city,
        zone=zone,
        type_=type_,
        max_fee=max_fee,
        skip=skip,
        limit=limit,
    )
    return [AttractionResponse.model_validate(item) for item in items]


@router.get("/filters", response_model=AttractionFilterOptions, summary="Retrieve available filter options")
def get_filter_options(
    *,
    db: Session = Depends(get_db),
) -> Any:
    """Returns distinct Indian states, zones, and attraction types for UI filtering."""
    states = sorted([r[0] for r in db.query(Attraction.state).distinct().all() if r[0]])
    zones = sorted([r[0] for r in db.query(Attraction.zone).distinct().all() if r[0]])
    types = sorted([r[0] for r in db.query(Attraction.type).distinct().all() if r[0]])
    total = db.query(Attraction).count()
    return AttractionFilterOptions(
        states=states,
        zones=zones,
        types=types,
        total_attractions=total,
    )


@router.get("/{place_id}", response_model=AttractionResponse, summary="Get attraction details by place_id")
def get_attraction_detail(
    *,
    db: Session = Depends(get_db),
    place_id: int,
) -> Any:
    """Fetches detailed metadata for a single Indian tourist attraction by numeric place_id."""
    item = crud_attraction.get_by_place_id(db, place_id=place_id)
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Attraction with place_id {place_id} not found.",
        )
    return AttractionResponse.model_validate(item)
