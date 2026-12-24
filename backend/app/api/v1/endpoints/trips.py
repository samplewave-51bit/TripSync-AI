"""
TripSync AI - Collaborative Trip Management & Preference Survey Endpoints
"""

from datetime import datetime, timezone
import re
from typing import Any, List
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from backend.app.api import deps
from backend.app.core.database import get_db
from backend.app.crud.crud_planning import planning as crud_planning
from backend.app.crud.crud_trip import trip as crud_trip
from backend.app.models.user import User
from backend.app.schemas.trip import (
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

router = APIRouter()


def _require_trip_and_member(db: Session, trip_id: str, user_id: str):
    """Validates trip existence and verifies user membership (Object-Level Authorization)."""
    trip_obj = crud_trip.get_with_members(db, trip_id=trip_id)
    if not trip_obj:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Trip workspace not found.",
        )
    member = crud_trip.get_member(db, trip_id=trip_id, user_id=user_id)
    if not member:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not a member of this trip workspace.",
        )
    return trip_obj, member


def _require_write_member(db: Session, trip_id: str, user_id: str):
    """Ensures user is a trip member with write permissions (blocks VIEWER role)."""
    trip_obj, member = _require_trip_and_member(db, trip_id, user_id)
    if member.role == "VIEWER":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Viewers have read-only access to this trip.",
        )
    return trip_obj, member


def _serialize_trip_summary(trip_obj, user_role: str) -> TripResponse:
    return TripResponse(
        id=trip_obj.id,
        title=trip_obj.title,
        description=trip_obj.description,
        start_date=trip_obj.start_date,
        end_date=trip_obj.end_date,
        created_by=trip_obj.created_by,
        invite_code=trip_obj.invite_code,
        status=trip_obj.status,
        created_at=trip_obj.created_at,
        updated_at=trip_obj.updated_at,
        member_count=len(trip_obj.members),
        user_role=user_role,
    )


@router.post("", response_model=TripResponse, status_code=status.HTTP_201_CREATED, summary="Create collaborative trip workspace")
def create_trip(
    *,
    db: Session = Depends(get_db),
    trip_in: TripCreate,
    current_user: User = Depends(deps.get_current_active_user),
) -> Any:
    """Creates a new trip, generates a unique invite code, and assigns creator as OWNER."""
    trip_obj = crud_trip.create_with_owner(db, obj_in=trip_in, owner_id=current_user.id)
    return _serialize_trip_summary(trip_obj, user_role="OWNER")


@router.get("", response_model=List[TripResponse], summary="List user's collaborative trips")
def list_my_trips(
    *,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user),
) -> Any:
    """Returns all trips the authenticated user has created or joined."""
    trips = crud_trip.get_user_trips(db, user_id=current_user.id)
    results = []
    for t in trips:
        role = next((m.role for m in t.members if m.user_id == current_user.id), "MEMBER")
        results.append(_serialize_trip_summary(t, user_role=role))
    return results


@router.post("/join", response_model=TripResponse, summary="Join trip via invite code")
def join_trip_by_invite(
    *,
    db: Session = Depends(get_db),
    join_req: TripJoinRequest,
    current_user: User = Depends(deps.get_current_active_user),
) -> Any:
    """Adds authenticated user as a MEMBER to an existing trip matching the invite code."""
    trip_obj = crud_trip.get_by_invite_code(db, invite_code=join_req.invite_code)
    if not trip_obj:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invalid invite code. No matching trip workspace found.",
        )

    existing_member = crud_trip.get_member(db, trip_id=trip_obj.id, user_id=current_user.id)
    if existing_member:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You are already a member of this trip.",
        )

    crud_trip.add_member(db, trip_id=trip_obj.id, user_id=current_user.id, role="MEMBER")
    db.refresh(trip_obj)
    return _serialize_trip_summary(trip_obj, user_role="MEMBER")


@router.get("/{trip_id}", response_model=TripDetailResponse, summary="Get trip workspace details and members")
def get_trip_details(
    *,
    db: Session = Depends(get_db),
    trip_id: str,
    current_user: User = Depends(deps.get_current_active_user),
) -> Any:
    """Retrieves detailed trip metadata and member roster (requires membership)."""
    trip_obj, current_member = _require_trip_and_member(db, trip_id, current_user.id)

    member_responses = [
        TripMemberResponse(
            id=m.id,
            trip_id=m.trip_id,
            user_id=m.user_id,
            role=m.role,
            joined_at=m.joined_at,
            user_full_name=m.user.full_name if m.user else None,
            user_email=m.user.email if m.user else None,
        )
        for m in trip_obj.members
    ]

    return TripDetailResponse(
        id=trip_obj.id,
        title=trip_obj.title,
        description=trip_obj.description,
        start_date=trip_obj.start_date,
        end_date=trip_obj.end_date,
        created_by=trip_obj.created_by,
        invite_code=trip_obj.invite_code,
        status=trip_obj.status,
        created_at=trip_obj.created_at,
        updated_at=trip_obj.updated_at,
        member_count=len(member_responses),
        user_role=current_member.role,
        members=member_responses,
    )


@router.put("/{trip_id}", response_model=TripResponse, summary="Update trip details")
def update_trip(
    *,
    db: Session = Depends(get_db),
    trip_id: str,
    trip_in: TripUpdate,
    current_user: User = Depends(deps.get_current_active_user),
) -> Any:
    """Updates trip metadata or status (requires OWNER or EDITOR role)."""
    trip_obj, current_member = _require_trip_and_member(db, trip_id, current_user.id)
    if current_member.role not in {"OWNER", "EDITOR"}:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only trip owners or editors can modify trip details.",
        )

    updated = crud_trip.update_trip(db, db_obj=trip_obj, obj_in=trip_in)
    return _serialize_trip_summary(updated, user_role=current_member.role)


@router.delete("/{trip_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Delete trip workspace")
def delete_trip(
    *,
    db: Session = Depends(get_db),
    trip_id: str,
    current_user: User = Depends(deps.get_current_active_user),
) -> None:
    """Deletes a trip workspace and all child records (requires OWNER role)."""
    trip_obj, current_member = _require_trip_and_member(db, trip_id, current_user.id)
    if current_member.role != "OWNER":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the trip owner can delete this trip workspace.",
        )
    crud_trip.remove(db, id=trip_obj.id)


@router.put("/{trip_id}/members/{member_user_id}", response_model=TripMemberResponse, summary="Update member role")
def update_member_role(
    *,
    db: Session = Depends(get_db),
    trip_id: str,
    member_user_id: str,
    role_in: TripMemberRoleUpdate,
    current_user: User = Depends(deps.get_current_active_user),
) -> Any:
    """Updates a member's collaboration role (requires OWNER role)."""
    _, current_member = _require_trip_and_member(db, trip_id, current_user.id)
    if current_member.role != "OWNER":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the trip owner can change member roles.",
        )

    target_member = crud_trip.get_member(db, trip_id=trip_id, user_id=member_user_id)
    if not target_member:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Target member not found in this trip.",
        )

    if target_member.user_id == current_user.id and role_in.role != "OWNER":
        trip_obj = crud_trip.get_with_members(db, trip_id=trip_id)
        owner_count = sum(1 for m in (trip_obj.members if trip_obj else []) if m.role == "OWNER")
        if owner_count <= 1:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Trip must have at least one owner. Transfer ownership before changing your role.",
            )

    updated_member = crud_trip.update_member_role(db, member=target_member, role=role_in.role)
    return TripMemberResponse(
        id=updated_member.id,
        trip_id=updated_member.trip_id,
        user_id=updated_member.user_id,
        role=updated_member.role,
        joined_at=updated_member.joined_at,
        user_full_name=updated_member.user.full_name if updated_member.user else None,
        user_email=updated_member.user.email if updated_member.user else None,
    )


@router.delete("/{trip_id}/members/{member_user_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Remove member or leave trip")
def remove_trip_member(
    *,
    db: Session = Depends(get_db),
    trip_id: str,
    member_user_id: str,
    current_user: User = Depends(deps.get_current_active_user),
) -> None:
    """Removes a member from a trip (allowed for OWNER or self-removal)."""
    _, current_member = _require_trip_and_member(db, trip_id, current_user.id)
    if current_member.role != "OWNER" and current_user.id != member_user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the trip owner can remove other members.",
        )

    target_member = crud_trip.get_member(db, trip_id=trip_id, user_id=member_user_id)
    if not target_member:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Member not found in this trip.",
        )

    if target_member.role == "OWNER":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Trip owner cannot be removed. Delete the trip instead.",
        )

    crud_trip.remove_member(db, member=target_member)


@router.put("/{trip_id}/preferences", response_model=PreferenceResponse, summary="Submit or update travel preference survey")
def submit_trip_preference(
    *,
    db: Session = Depends(get_db),
    trip_id: str,
    pref_in: PreferenceSubmit,
    current_user: User = Depends(deps.get_current_active_user),
) -> Any:
    """Submits or updates the authenticated member's travel preferences for this trip."""
    _require_trip_and_member(db, trip_id, current_user.id)
    pref = crud_trip.upsert_preference(
        db, trip_id=trip_id, user_id=current_user.id, obj_in=pref_in
    )
    return PreferenceResponse.model_validate(pref)


@router.get("/{trip_id}/preferences", response_model=GroupPreferenceSummary, summary="Retrieve group preference summary")
def get_group_preferences(
    *,
    db: Session = Depends(get_db),
    trip_id: str,
    current_user: User = Depends(deps.get_current_active_user),
) -> Any:
    """Retrieves aggregated group preference statistics and member surveys."""
    _require_trip_and_member(db, trip_id, current_user.id)
    summary = crud_trip.build_group_preference_summary(db, trip_id=trip_id)
    return GroupPreferenceSummary(
        trip_id=summary["trip_id"],
        total_members=summary["total_members"],
        submitted_count=summary["submitted_count"],
        completion_rate_pct=summary["completion_rate_pct"],
        avg_budget_min=summary["avg_budget_min"],
        avg_budget_max=summary["avg_budget_max"],
        dominant_pace=summary["dominant_pace"],
        avg_category_weights=summary["avg_category_weights"],
        member_preferences=[
            PreferenceResponse.model_validate(p) for p in summary["member_preferences"]
        ],
    )


@router.get("/{trip_id}/export", summary="Export complete trip plan as downloadable JSON")
def export_trip_plan(
    *,
    db: Session = Depends(get_db),
    trip_id: str,
    current_user: User = Depends(deps.get_current_active_user),
) -> Any:
    """Exports trip metadata, members, day-by-day itinerary, budget, and votes as JSON."""
    trip_obj, current_member = _require_trip_and_member(db, trip_id, current_user.id)
    days = crud_planning.get_itinerary(db, trip_id=trip_id)
    budget = crud_planning.get_budget_summary(db, trip_id=trip_id)
    votes = crud_planning.get_vote_tallies(db, trip_id=trip_id, current_user_id=current_user.id)

    slug = re.sub(r"[^a-z0-9]+", "-", trip_obj.title.lower()).strip("-") or "trip"
    payload = {
        "exported_at": datetime.now(timezone.utc).isoformat(),
        "exported_by_role": current_member.role,
        "trip": {
            "id": trip_obj.id,
            "title": trip_obj.title,
            "description": trip_obj.description,
            "start_date": trip_obj.start_date.isoformat() if trip_obj.start_date else None,
            "end_date": trip_obj.end_date.isoformat() if trip_obj.end_date else None,
            "status": trip_obj.status,
            "invite_code": trip_obj.invite_code,
        },
        "members": [
            {
                "full_name": m.user.full_name if m.user else None,
                "email": m.user.email if m.user else None,
                "role": m.role,
            }
            for m in trip_obj.members
        ],
        "itinerary": [
            {
                "day_number": d.day_number,
                "stops": [
                    {
                        "name": item.attraction.name if item.attraction else None,
                        "city": item.attraction.city if item.attraction else None,
                        "state": item.attraction.state if item.attraction else None,
                        "start_time": item.start_time,
                        "end_time": item.end_time,
                        "entrance_fee_inr": item.attraction.entrance_fee_inr if item.attraction else 0,
                        "notes": item.notes,
                    }
                    for item in d.items
                ],
            }
            for d in days
        ],
        "budget": {
            "member_count": budget["member_count"],
            "total_estimated": budget["total_estimated"],
            "total_actual": budget["total_actual"],
            "per_person_estimated": budget["per_person_estimated"],
            "per_person_actual": budget["per_person_actual"],
            "items": [
                {
                    "category": i.category,
                    "title": i.title,
                    "estimated_cost": i.estimated_cost,
                    "actual_cost": i.actual_cost,
                }
                for i in budget["items"]
            ],
        },
        "votes": votes,
    }
    return JSONResponse(
        content=payload,
        headers={"Content-Disposition": f'attachment; filename="tripsync-{slug}.json"'},
    )
