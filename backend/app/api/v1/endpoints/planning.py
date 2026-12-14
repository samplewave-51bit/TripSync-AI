"""
TripSync AI - AI Recommendations, Collaborative Voting, Budgeting & Itinerary Endpoints
"""

import math
import time
from typing import Any, List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.app.api import deps
from backend.app.api.v1.endpoints.trips import _require_trip_and_member
from backend.app.core.database import get_db
from backend.app.core.observability import ObservabilityRegistry
from backend.app.crud.crud_attraction import attraction as crud_attraction
from backend.app.crud.crud_planning import planning as crud_planning
from backend.app.crud.crud_trip import trip as crud_trip
from backend.app.models.destination import Attraction
from backend.app.models.user import User
from backend.app.schemas.attraction import AttractionResponse
from backend.app.schemas.planning import (
    AutoPlanRequest,
    AutoPlanResponse,
    BudgetItemCreate,
    BudgetItemResponse,
    BudgetSummaryResponse,
    ItineraryDayResponse,
    ItineraryItemCreate,
    ItineraryItemResponse,
    ItineraryItemUpdate,
    PlannedDayResponse,
    PlannedStopResponse,
    RecommendationGenerateRequest,
    RecommendationResponse,
    VoteSubmit,
    VoteTally,
)
from ml_pipeline.src.inference import (
    AggregationStrategy,
    RecommendationEngine,
    TravelConstraints,
    UserPreference,
)

router = APIRouter()


def _map_budget_tier(budget_max: float) -> int:
    if budget_max <= 3000.0:
        return 0
    if budget_max <= 20000.0:
        return 1
    return 2


def _map_pacing(pace: str) -> int:
    mapping = {"FAST": 0, "MODERATE": 1, "SLOW": 2}
    return mapping.get(pace.upper(), 1)


def _serialize_recommendation(rec_obj, attr_obj: Attraction) -> RecommendationResponse:
    return RecommendationResponse(
        id=rec_obj.id,
        trip_id=rec_obj.trip_id,
        attraction_id=rec_obj.attraction_id,
        place_id=attr_obj.place_id,
        name=attr_obj.name,
        city=attr_obj.city,
        state=attr_obj.state,
        zone=attr_obj.zone,
        type=attr_obj.type,
        rating=attr_obj.rating,
        entrance_fee_inr=attr_obj.entrance_fee_inr,
        time_needed_hrs=attr_obj.time_needed_hrs,
        latitude=attr_obj.latitude,
        longitude=attr_obj.longitude,
        group_score=rec_obj.group_score,
        lowest_member_score=rec_obj.lowest_member_score,
        agreement_index=rec_obj.agreement_index,
        rank=rec_obj.rank,
        explanation_breakdown=rec_obj.explanation_breakdown,
        generated_at=rec_obj.generated_at,
    )


# --- AI Recommendations ---
@router.post(
    "/{trip_id}/recommendations/generate",
    response_model=List[RecommendationResponse],
    summary="Generate AI Social Choice group recommendations",
)
def generate_trip_recommendations(
    *,
    db: Session = Depends(get_db),
    trip_id: str,
    req: RecommendationGenerateRequest,
    current_user: User = Depends(deps.get_current_active_user),
) -> Any:
    """
    Runs the ML RecommendationEngine across all trip members' preferences using Social Choice
    aggregation (Consensus, Nash, Borda, or Least Misery) and persists ranked results.
    """
    trip_obj, _ = _require_trip_and_member(db, trip_id, current_user.id)

    prefs_list = crud_trip.get_trip_preferences(db, trip_id=trip_id)
    prefs_by_user = {p.user_id: p for p in prefs_list}

    ml_users: List[UserPreference] = []
    for m in trip_obj.members:
        member_name = m.user.full_name if m.user else f"Member-{m.user_id[:6]}"
        p = prefs_by_user.get(m.user_id)
        if p:
            w = p.category_weights or {}
            ml_users.append(
                UserPreference(
                    user_id=m.user_id,
                    name=member_name,
                    pref_culture=float(w.get("culture", 0.2)),
                    pref_nature=float(w.get("nature", 0.2)),
                    pref_spiritual=float(w.get("spiritual", 0.2)),
                    pref_adventure=float(w.get("adventure", 0.2)),
                    pref_urban=float(w.get("urban", 0.2)),
                    budget_tier=_map_budget_tier(p.budget_max),
                    pacing_pref=_map_pacing(p.pace_preference),
                )
            )
        else:
            ml_users.append(UserPreference(user_id=m.user_id, name=member_name))

    constraints = TravelConstraints(
        target_states=req.target_states,
        target_cities=req.target_cities,
        target_zone=req.target_zone,
        max_entrance_fee_inr=req.max_entrance_fee_inr,
        exclude_weekly_off=req.exclude_weekly_off,
        max_duration_hrs=req.max_duration_hrs,
        min_rating=req.min_rating,
    )

    engine = RecommendationEngine.get_instance()
    t0 = time.perf_counter()
    ml_recs = engine.recommend_for_group(
        users=ml_users,
        strategy=AggregationStrategy(req.strategy),
        top_k=req.top_k,
        constraints=constraints,
    )
    ml_latency_ms = (time.perf_counter() - t0) * 1000
    ObservabilityRegistry.get_instance().record_ml_inference(
        latency_ms=ml_latency_ms,
        scores=[r.score for r in ml_recs],
        agreements=[r.agreement_index for r in ml_recs],
    )

    if not ml_recs:
        crud_planning.save_recommendations(db, trip_id=trip_id, recs_data=[])
        return []

    # Map place_ids to persisted Attraction rows
    place_ids = [r.place_id for r in ml_recs]
    attractions = db.query(Attraction).filter(Attraction.place_id.in_(place_ids)).all()
    attr_by_place_id = {a.place_id: a for a in attractions}

    to_save = []
    attr_lookup = {}
    for r in ml_recs:
        attr_obj = attr_by_place_id.get(r.place_id)
        if not attr_obj:
            continue
        lowest_score = min(r.individual_scores.values()) if r.individual_scores else r.score
        to_save.append({
            "attraction_id": attr_obj.id,
            "group_score": r.score,
            "lowest_member_score": lowest_score,
            "agreement_index": r.agreement_index,
            "rank": r.rank,
            "explanation_breakdown": {
                "strategy": req.strategy,
                "thematic_match_pct": r.thematic_match_pct,
                "budget_fit_pct": r.budget_fit_pct,
                "pacing_alignment_pct": r.pacing_alignment_pct,
                "individual_scores": r.individual_scores,
                "summary": r.explanation,
            },
        })
        attr_lookup[attr_obj.id] = attr_obj

    saved = crud_planning.save_recommendations(db, trip_id=trip_id, recs_data=to_save)
    return [_serialize_recommendation(rec, attr_lookup[rec.attraction_id]) for rec in saved]


@router.get(
    "/{trip_id}/recommendations",
    response_model=List[RecommendationResponse],
    summary="Retrieve persisted AI recommendations for a trip",
)
def get_trip_recommendations(
    *,
    db: Session = Depends(get_db),
    trip_id: str,
    current_user: User = Depends(deps.get_current_active_user),
) -> Any:
    """Returns previously generated and persisted AI group recommendations."""
    _require_trip_and_member(db, trip_id, current_user.id)
    recs = crud_planning.get_recommendations(db, trip_id=trip_id)
    return [_serialize_recommendation(r, r.attraction) for r in recs if r.attraction]


# --- Collaborative Voting ---
@router.post("/{trip_id}/votes", response_model=VoteTally, summary="Cast or update member vote")
def cast_vote(
    *,
    db: Session = Depends(get_db),
    trip_id: str,
    vote_in: VoteSubmit,
    current_user: User = Depends(deps.get_current_active_user),
) -> Any:
    """Casts or updates a member's upvote (+1), veto (-1), or abstain (0) ballot."""
    _require_trip_and_member(db, trip_id, current_user.id)
    crud_planning.upsert_vote(db, trip_id=trip_id, user_id=current_user.id, obj_in=vote_in)
    tallies = crud_planning.get_vote_tallies(db, trip_id=trip_id, current_user_id=current_user.id)
    match = next(
        (t for t in tallies if t["target_type"] == vote_in.target_type and t["target_id"] == vote_in.target_id),
        None,
    )
    if match is None:
        return VoteTally(
            target_type=vote_in.target_type,
            target_id=vote_in.target_id,
            upvotes=1 if vote_in.vote_value > 0 else 0,
            downvotes=1 if vote_in.vote_value < 0 else 0,
            net_score=vote_in.vote_value,
            user_vote=vote_in.vote_value,
        )
    return VoteTally(**match)


@router.get("/{trip_id}/votes", response_model=List[VoteTally], summary="Get trip vote tallies")
def get_votes(
    *,
    db: Session = Depends(get_db),
    trip_id: str,
    current_user: User = Depends(deps.get_current_active_user),
) -> Any:
    """Returns aggregated vote tallies for all voted targets in the trip."""
    _require_trip_and_member(db, trip_id, current_user.id)
    tallies = crud_planning.get_vote_tallies(db, trip_id=trip_id, current_user_id=current_user.id)
    return [VoteTally(**t) for t in tallies]


# --- Shared Budget Tracking ---
@router.post(
    "/{trip_id}/budget",
    response_model=BudgetItemResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Add collaborative budget expense",
)
def add_budget_item(
    *,
    db: Session = Depends(get_db),
    trip_id: str,
    item_in: BudgetItemCreate,
    current_user: User = Depends(deps.get_current_active_user),
) -> Any:
    """Adds an expense line item to the trip budget."""
    _require_trip_and_member(db, trip_id, current_user.id)
    item = crud_planning.create_budget_item(
        db, trip_id=trip_id, user_id=current_user.id, obj_in=item_in
    )
    return BudgetItemResponse.model_validate(item)


@router.get("/{trip_id}/budget", response_model=BudgetSummaryResponse, summary="Get trip budget & per-person split")
def get_budget_summary(
    *,
    db: Session = Depends(get_db),
    trip_id: str,
    current_user: User = Depends(deps.get_current_active_user),
) -> Any:
    """Returns all budget line items along with group totals and per-person split."""
    _require_trip_and_member(db, trip_id, current_user.id)
    summary = crud_planning.get_budget_summary(db, trip_id=trip_id)
    return BudgetSummaryResponse(
        trip_id=summary["trip_id"],
        member_count=summary["member_count"],
        total_estimated=summary["total_estimated"],
        total_actual=summary["total_actual"],
        per_person_estimated=summary["per_person_estimated"],
        per_person_actual=summary["per_person_actual"],
        items=[BudgetItemResponse.model_validate(i) for i in summary["items"]],
    )


@router.delete("/{trip_id}/budget/{item_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Delete budget item")
def delete_budget_item(
    *,
    db: Session = Depends(get_db),
    trip_id: str,
    item_id: str,
    current_user: User = Depends(deps.get_current_active_user),
) -> None:
    """Removes a budget item from the trip."""
    _require_trip_and_member(db, trip_id, current_user.id)
    deleted = crud_planning.delete_budget_item(db, trip_id=trip_id, item_id=item_id)
    if not deleted:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Budget item not found.")


# --- Day-by-Day Itinerary Scheduling ---
@router.post(
    "/{trip_id}/itinerary/items",
    response_model=ItineraryItemResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Schedule attraction into trip itinerary day",
)
def add_itinerary_item(
    *,
    db: Session = Depends(get_db),
    trip_id: str,
    item_in: ItineraryItemCreate,
    current_user: User = Depends(deps.get_current_active_user),
) -> Any:
    """Adds an attraction stop to the specified day_number of the trip itinerary."""
    _require_trip_and_member(db, trip_id, current_user.id)
    attr_obj = crud_attraction.get(db, id=item_in.attraction_id)
    if not attr_obj:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Attraction not found.")

    item = crud_planning.add_itinerary_item(db, trip_id=trip_id, obj_in=item_in)
    return ItineraryItemResponse(
        id=item.id,
        itinerary_day_id=item.itinerary_day_id,
        attraction_id=item.attraction_id,
        start_time=item.start_time,
        end_time=item.end_time,
        sort_order=item.sort_order,
        notes=item.notes,
        attraction=AttractionResponse.model_validate(attr_obj),
    )


@router.get("/{trip_id}/itinerary", response_model=List[ItineraryDayResponse], summary="Get day-by-day trip itinerary")
def get_trip_itinerary(
    *,
    db: Session = Depends(get_db),
    trip_id: str,
    current_user: User = Depends(deps.get_current_active_user),
) -> Any:
    """Retrieves the complete day-by-day scheduled itinerary with nested attraction details."""
    _require_trip_and_member(db, trip_id, current_user.id)
    days = crud_planning.get_itinerary(db, trip_id=trip_id)
    return [ItineraryDayResponse.model_validate(d) for d in days]


@router.put(
    "/{trip_id}/itinerary/items/{item_id}",
    response_model=ItineraryItemResponse,
    summary="Update itinerary item timing, day, or notes",
)
def update_itinerary_item(
    *,
    db: Session = Depends(get_db),
    trip_id: str,
    item_id: str,
    item_in: ItineraryItemUpdate,
    current_user: User = Depends(deps.get_current_active_user),
) -> Any:
    """Updates an existing scheduled stop's time slot, day_number, or notes."""
    _require_trip_and_member(db, trip_id, current_user.id)
    updated = crud_planning.update_itinerary_item(db, trip_id=trip_id, item_id=item_id, obj_in=item_in)
    if not updated:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Itinerary item not found.")
    attr_obj = crud_attraction.get(db, id=updated.attraction_id)
    return ItineraryItemResponse(
        id=updated.id,
        itinerary_day_id=updated.itinerary_day_id,
        attraction_id=updated.attraction_id,
        start_time=updated.start_time,
        end_time=updated.end_time,
        sort_order=updated.sort_order,
        notes=updated.notes,
        attraction=AttractionResponse.model_validate(attr_obj) if attr_obj else None,
    )


@router.delete("/{trip_id}/itinerary/items/{item_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Remove itinerary item")
def delete_itinerary_item(
    *,
    db: Session = Depends(get_db),
    trip_id: str,
    item_id: str,
    current_user: User = Depends(deps.get_current_active_user),
) -> None:
    """Removes a scheduled attraction stop from the itinerary."""
    _require_trip_and_member(db, trip_id, current_user.id)
    deleted = crud_planning.delete_itinerary_item(db, trip_id=trip_id, item_id=item_id)
    if not deleted:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Itinerary item not found.")


def _haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Computes great-circle distance in kilometers between two WGS84 points."""
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def _format_minutes(total_mins: int) -> str:
    hrs = (total_mins // 60) % 24
    mins = total_mins % 60
    return f"{hrs:02d}:{mins:02d}"


def _best_time_rank(best_time: str) -> int:
    bt = (best_time or "").lower()
    if "morning" in bt:
        return 0
    if "all" in bt:
        return 1
    if "afternoon" in bt:
        return 2
    if "evening" in bt or "night" in bt:
        return 3
    return 1


@router.post(
    "/{trip_id}/itinerary/auto-plan",
    response_model=AutoPlanResponse,
    summary="Auto-generate a multi-day trip plan around a chosen Indian location",
)
def auto_generate_trip_plan(
    *,
    db: Session = Depends(get_db),
    trip_id: str,
    req: AutoPlanRequest,
    current_user: User = Depends(deps.get_current_active_user),
) -> Any:
    """
    Given a chosen Indian location (place_id, city, or state) and number of days (1-14),
    clusters nearby attractions by Haversine distance, scores them with the group's AI
    preference model, and schedules them into Day 1..N with realistic time slots.
    """
    trip_obj, _ = _require_trip_and_member(db, trip_id, current_user.id)

    # 1. Build ML user vectors from trip members' preferences
    prefs_list = crud_trip.get_trip_preferences(db, trip_id=trip_id)
    prefs_by_user = {p.user_id: p for p in prefs_list}
    ml_users: List[UserPreference] = []
    pacing_values: List[int] = []
    for m in trip_obj.members:
        member_name = m.user.full_name if m.user else f"Member-{m.user_id[:6]}"
        p = prefs_by_user.get(m.user_id)
        if p:
            w = p.category_weights or {}
            pace_code = _map_pacing(p.pace_preference)
            pacing_values.append(pace_code)
            ml_users.append(
                UserPreference(
                    user_id=m.user_id,
                    name=member_name,
                    pref_culture=float(w.get("culture", 0.2)),
                    pref_nature=float(w.get("nature", 0.2)),
                    pref_spiritual=float(w.get("spiritual", 0.2)),
                    pref_adventure=float(w.get("adventure", 0.2)),
                    pref_urban=float(w.get("urban", 0.2)),
                    budget_tier=_map_budget_tier(p.budget_max),
                    pacing_pref=pace_code,
                )
            )
        else:
            pacing_values.append(1)
            ml_users.append(UserPreference(user_id=m.user_id, name=member_name))

    avg_pace = round(sum(pacing_values) / len(pacing_values)) if pacing_values else 1
    daily_hour_cap = {0: 7.5, 1: 6.5, 2: 5.0}.get(avg_pace, 6.5)

    # 2. Score all 323 attractions with the AI engine
    engine = RecommendationEngine.get_instance()
    all_scored = engine.recommend_for_group(
        users=ml_users,
        strategy=AggregationStrategy(req.strategy),
        top_k=350,
    )
    score_by_place_id = {r.place_id: r.score for r in all_scored}

    all_attractions = db.query(Attraction).all()
    if not all_attractions:
        raise HTTPException(status_code=404, detail="Attraction catalog is empty.")

    attr_by_pid = {a.place_id: a for a in all_attractions}

    # 3. Resolve anchor attraction
    anchor = None
    if req.anchor_place_id is not None:
        anchor = attr_by_pid.get(req.anchor_place_id)
        if not anchor:
            raise HTTPException(status_code=404, detail=f"Location place_id={req.anchor_place_id} not found.")
    elif req.target_city:
        city_matches = [a for a in all_attractions if a.city.lower() == req.target_city.strip().lower()]
        if city_matches:
            anchor = max(city_matches, key=lambda a: score_by_place_id.get(a.place_id, a.rating))
    elif req.target_state:
        state_matches = [a for a in all_attractions if a.state.lower() == req.target_state.strip().lower()]
        if state_matches:
            anchor = max(state_matches, key=lambda a: score_by_place_id.get(a.place_id, a.rating))

    if anchor is None:
        top_pid = all_scored[0].place_id if all_scored else all_attractions[0].place_id
        anchor = attr_by_pid[top_pid]

    # 4. Rank nearby candidates by distance + AI score
    candidates = []
    for a in all_attractions:
        dist = _haversine_km(anchor.latitude, anchor.longitude, a.latitude, a.longitude)
        ai_sc = score_by_place_id.get(a.place_id, a.rating)
        candidates.append((a, dist, ai_sc))

    within_radius = [c for c in candidates if c[1] <= req.radius_km]
    target_total_stops = req.num_days * 3
    if len(within_radius) < req.num_days * 2:
        # Expand to nearest attractions if sparse region
        candidates.sort(key=lambda c: (c[1], -c[2]))
        pool = candidates[: max(target_total_stops + 4, req.num_days * 3)]
    else:
        # Prioritize high AI score within radius, keeping anchor first
        within_radius.sort(key=lambda c: (-c[2], c[1]))
        pool = within_radius[: max(target_total_stops + 4, req.num_days * 3)]

    # Ensure anchor is first in pool
    pool_without_anchor = [c for c in pool if c[0].place_id != anchor.place_id]
    ordered_pool = [(anchor, 0.0, score_by_place_id.get(anchor.place_id, anchor.rating))] + pool_without_anchor

    # 5. Distribute stops across Day 1 .. Day N respecting daily hour budget
    day_buckets: List[List[tuple]] = [[] for _ in range(req.num_days)]
    day_hours = [0.0 for _ in range(req.num_days)]

    # First pass: guarantee at least 1 stop per day if available
    idx = 0
    for d in range(req.num_days):
        if idx < len(ordered_pool):
            cand = ordered_pool[idx]
            day_buckets[d].append(cand)
            day_hours[d] += cand[0].time_needed_hrs
            idx += 1

    # Second pass: fill remaining capacity up to 3-4 stops or daily_hour_cap
    while idx < len(ordered_pool):
        placed = False
        for d in range(req.num_days):
            cand = ordered_pool[idx]
            dur = cand[0].time_needed_hrs
            if len(day_buckets[d]) < 4 and (day_hours[d] + dur <= daily_hour_cap or len(day_buckets[d]) < 2):
                day_buckets[d].append(cand)
                day_hours[d] += dur
                idx += 1
                placed = True
                break
        if not placed:
            break

    # 6. Format each day with time-of-day ordering & realistic timestamps
    planned_days: List[PlannedDayResponse] = []
    days_to_save = []
    total_stops = 0
    total_fee = 0.0

    for d_idx, bucket in enumerate(day_buckets, start=1):
        bucket.sort(key=lambda c: _best_time_rank(c[0].best_time_to_visit))
        cursor_mins = 9 * 60  # Start day at 09:00
        stops: List[PlannedStopResponse] = []
        day_fee = 0.0
        day_hrs = 0.0

        for attr_obj, dist_km, ai_sc in bucket:
            dur_hrs = float(attr_obj.time_needed_hrs or 1.5)
            dur_mins = max(30, int(round(dur_hrs * 60)))
            start_str = _format_minutes(cursor_mins)
            end_str = _format_minutes(cursor_mins + dur_mins)
            cursor_mins += dur_mins + 30  # 30-min travel/lunch buffer

            stops.append(
                PlannedStopResponse(
                    place_id=attr_obj.place_id,
                    attraction_id=attr_obj.id,
                    name=attr_obj.name,
                    city=attr_obj.city,
                    state=attr_obj.state,
                    type=attr_obj.type,
                    rating=attr_obj.rating,
                    entrance_fee_inr=attr_obj.entrance_fee_inr,
                    time_needed_hrs=dur_hrs,
                    best_time_to_visit=attr_obj.best_time_to_visit,
                    weekly_off=attr_obj.weekly_off,
                    latitude=attr_obj.latitude,
                    longitude=attr_obj.longitude,
                    distance_from_anchor_km=round(dist_km, 1),
                    ai_score=round(float(ai_sc), 2),
                    start_time=start_str,
                    end_time=end_str,
                )
            )
            day_fee += float(attr_obj.entrance_fee_inr)
            day_hrs += dur_hrs

        total_stops += len(stops)
        total_fee += day_fee
        planned_days.append(
            PlannedDayResponse(
                day_number=d_idx,
                total_hours=round(day_hrs, 1),
                total_fee_inr=round(day_fee, 2),
                stops=stops,
            )
        )
        days_to_save.append({
            "day_number": d_idx,
            "stops": [s.model_dump() for s in stops],
        })

    if req.save_to_itinerary:
        crud_planning.replace_itinerary_with_plan(db, trip_id=trip_id, days_data=days_to_save)

    return AutoPlanResponse(
        trip_id=trip_id,
        anchor_name=anchor.name,
        anchor_city=anchor.city,
        anchor_state=anchor.state,
        num_days=req.num_days,
        total_stops=total_stops,
        total_estimated_fee_inr=round(total_fee, 2),
        saved_to_itinerary=req.save_to_itinerary,
        days=planned_days,
    )
