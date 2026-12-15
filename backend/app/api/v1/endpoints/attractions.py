"""
TripSync AI - Indian Tourism Attraction Catalog Endpoints
"""

from typing import Any, List, Optional
from urllib.parse import quote
from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
import httpx
from sqlalchemy.orm import Session

from backend.app.core.cache import catalog_cache
from backend.app.core.database import get_db
from backend.app.crud.crud_attraction import attraction as crud_attraction
from backend.app.models.destination import Attraction
from backend.app.schemas.attraction import (
    AttractionFilterOptions,
    AttractionResponse,
    AttractionRichDetails,
)

router = APIRouter()


@router.get("", response_model=List[AttractionResponse], summary="Search and filter Indian attractions")
def list_attractions(
    *,
    response: Response,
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
    cache_key = f"attractions:{query or ''}|{state or ''}|{city or ''}|{zone or ''}|{type_ or ''}|{max_fee}|{skip}|{limit}"
    cached = catalog_cache.get(cache_key)
    response.headers["Cache-Control"] = "public, max-age=300"
    if cached is not None:
        return cached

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
    result = [AttractionResponse.model_validate(item) for item in items]
    if result:
        catalog_cache.set(cache_key, result)
    return result


@router.get("/filters", response_model=AttractionFilterOptions, summary="Retrieve available filter options")
def get_filter_options(
    *,
    response: Response,
    db: Session = Depends(get_db),
) -> Any:
    """Returns distinct Indian states, cities, zones, and attraction types for UI filtering."""
    cache_key = "attractions:filters"
    cached = catalog_cache.get(cache_key)
    response.headers["Cache-Control"] = "public, max-age=300"
    if cached is not None:
        return cached

    states = sorted([r[0] for r in db.query(Attraction.state).distinct().all() if r[0]])
    cities = sorted([r[0] for r in db.query(Attraction.city).distinct().all() if r[0]])
    zones = sorted([r[0] for r in db.query(Attraction.zone).distinct().all() if r[0]])
    types = sorted([r[0] for r in db.query(Attraction.type).distinct().all() if r[0]])
    total = db.query(Attraction).count()
    result = AttractionFilterOptions(
        states=states,
        cities=cities,
        zones=zones,
        types=types,
        total_attractions=total,
    )
    if total > 0:
        catalog_cache.set(cache_key, result)
    return result


def _build_crowd_tip(item: Attraction) -> str:
    bt = (item.best_time_to_visit or "").lower()
    if "morning" in bt:
        return (
            f"Best visited early in the morning ({item.time_needed_hrs}h typical visit) "
            "for cooler weather, softer photography light, and lighter crowds."
        )
    if "evening" in bt or "night" in bt:
        return (
            f"Most visitors arrive in the late afternoon or evening ({item.time_needed_hrs}h typical visit) "
            "for sunset views and evening illumination."
        )
    if "afternoon" in bt:
        return (
            f"Often visited mid-day ({item.time_needed_hrs}h typical visit). "
            "Carry water and sun protection if exploring outdoor areas."
        )
    return (
        f"Open throughout the day ({item.time_needed_hrs}h typical visit). "
        "Weekday mornings generally offer the calmest experience."
    )


def _fetch_wikipedia_and_images(name: str, city: str) -> tuple[str, list[str]]:
    """Fetches a concise site summary from Wikipedia and up to 4 real photos from Wikimedia Commons."""
    summary_text = ""
    images: list[str] = []
    headers = {"User-Agent": "TripSyncAI/1.0 (https://github.com/samplewave-51bit/TripSync-AI)"}

    try:
        with httpx.Client(timeout=2.5, headers=headers, follow_redirects=True) as client:
            # 1. Wikipedia REST Summary
            wiki_title = quote(name.replace(" ", "_"))
            resp = client.get(f"https://en.wikipedia.org/api/rest_v1/page/summary/{wiki_title}")
            if resp.status_code != 200:
                # Try searching Wikipedia for "<name> <city>"
                search_resp = client.get(
                    "https://en.wikipedia.org/w/api.php",
                    params={
                        "action": "query",
                        "list": "search",
                        "srsearch": f"{name} {city}",
                        "srlimit": 1,
                        "format": "json",
                    },
                )
                if search_resp.status_code == 200:
                    hits = search_resp.json().get("query", {}).get("search", [])
                    if hits:
                        best_title = quote(hits[0]["title"].replace(" ", "_"))
                        resp = client.get(f"https://en.wikipedia.org/api/rest_v1/page/summary/{best_title}")

            if resp.status_code == 200:
                data = resp.json()
                summary_text = data.get("extract", "") or ""
                thumb = data.get("originalimage", {}).get("source") or data.get("thumbnail", {}).get("source")
                if thumb:
                    images.append(thumb)

            # 2. Wikimedia Commons photo search for gallery
            commons_resp = client.get(
                "https://commons.wikimedia.org/w/api.php",
                params={
                    "action": "query",
                    "generator": "search",
                    "gsrsearch": f"{name} {city} filetype:bitmap",
                    "gsrnamespace": 6,
                    "gsrlimit": 5,
                    "prop": "imageinfo",
                    "iiprop": "url",
                    "iiurlwidth": 800,
                    "format": "json",
                },
            )
            if commons_resp.status_code == 200:
                pages = commons_resp.json().get("query", {}).get("pages", {})
                for page in pages.values():
                    info = (page.get("imageinfo") or [{}])[0]
                    url = info.get("thumburl") or info.get("url")
                    if url and not url.lower().endswith(".svg") and url not in images:
                        images.append(url)
                    if len(images) >= 4:
                        break
    except Exception:
        pass

    return summary_text, images[:4]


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


@router.get("/{place_id}/details", response_model=AttractionRichDetails, summary="Get rich site info, photos, and visitor heuristics")
def get_attraction_rich_details(
    *,
    db: Session = Depends(get_db),
    place_id: int,
) -> Any:
    """Fetches site summary, photos (via Wikipedia/Wikimedia Commons), and practical visitor heuristics."""
    item = crud_attraction.get_by_place_id(db, place_id=place_id)
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Attraction with place_id {place_id} not found.",
        )

    summary_text, images = _fetch_wikipedia_and_images(item.name, item.city)
    if not summary_text:
        sig = item.significance or "landmark"
        summary_text = (
            f"{item.name} is a notable {item.type.lower()} located in {item.city}, {item.state} "
            f"({item.zone} India), recognized for its {sig.lower()} significance."
        )

    base = AttractionResponse.model_validate(item).model_dump()
    return AttractionRichDetails(
        **base,
        summary=summary_text,
        images=images,
        crowd_and_timing_tip=_build_crowd_tip(item),
        map_url=f"https://www.openstreetmap.org/?mlat={item.latitude}&mlon={item.longitude}#map=15/{item.latitude}/{item.longitude}",
    )
