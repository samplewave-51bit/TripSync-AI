"""
TripSync AI - Trip Collaboration, Membership & Preference Survey Repository
"""

from collections import Counter
import secrets
import string
from typing import Any, Dict, List, Optional
from sqlalchemy.orm import Session, joinedload

from backend.app.crud.base import CRUDBase
from backend.app.models.trip import Preference, Trip, TripMember
from backend.app.schemas.trip import PreferenceSubmit, TripCreate, TripUpdate


class CRUDTrip(CRUDBase[Trip, TripCreate, TripUpdate]):
    """Repository handling collaborative trips, memberships, and preference surveys."""

    def _generate_invite_code(self, db: Session) -> str:
        """Generates a unique, human-friendly 8-character invite code (e.g. TS-7X9K2M)."""
        alphabet = string.ascii_uppercase + string.digits
        for _ in range(10):
            code = "TS-" + "".join(secrets.choice(alphabet) for _ in range(6))
            existing = db.query(Trip).filter(Trip.invite_code == code).first()
            if not existing:
                return code
        return "TS-" + secrets.token_hex(4).upper()

    def create_with_owner(self, db: Session, *, obj_in: TripCreate, owner_id: str) -> Trip:
        """Creates a new trip and automatically registers creator as OWNER."""
        invite_code = self._generate_invite_code(db)
        trip_obj = Trip(
            title=obj_in.title.strip(),
            description=obj_in.description,
            start_date=obj_in.start_date,
            end_date=obj_in.end_date,
            created_by=owner_id,
            invite_code=invite_code,
            status="PLANNING",
        )
        db.add(trip_obj)
        db.flush()

        owner_member = TripMember(
            trip_id=trip_obj.id,
            user_id=owner_id,
            role="OWNER",
        )
        db.add(owner_member)
        db.commit()
        db.refresh(trip_obj)
        return trip_obj

    def get_by_invite_code(self, db: Session, *, invite_code: str) -> Optional[Trip]:
        normalized_code = invite_code.strip().upper()
        return db.query(Trip).filter(Trip.invite_code == normalized_code).first()

    def get_user_trips(self, db: Session, *, user_id: str) -> List[Trip]:
        """Retrieves all trips where the user is an active member."""
        return (
            db.query(Trip)
            .join(TripMember, Trip.id == TripMember.trip_id)
            .filter(TripMember.user_id == user_id)
            .options(joinedload(Trip.members))
            .order_by(Trip.created_at.desc())
            .all()
        )

    def get_with_members(self, db: Session, *, trip_id: str) -> Optional[Trip]:
        return (
            db.query(Trip)
            .filter(Trip.id == trip_id)
            .options(joinedload(Trip.members).joinedload(TripMember.user))
            .first()
        )

    def update_trip(self, db: Session, *, db_obj: Trip, obj_in: TripUpdate) -> Trip:
        update_data = obj_in.model_dump(exclude_unset=True)
        for field, value in update_data.items():
            if hasattr(db_obj, field):
                setattr(db_obj, field, value)
        db.add(db_obj)
        db.commit()
        db.refresh(db_obj)
        return db_obj

    # Membership Operations
    def get_member(self, db: Session, *, trip_id: str, user_id: str) -> Optional[TripMember]:
        return (
            db.query(TripMember)
            .filter(TripMember.trip_id == trip_id, TripMember.user_id == user_id)
            .first()
        )

    def add_member(
        self, db: Session, *, trip_id: str, user_id: str, role: str = "MEMBER"
    ) -> TripMember:
        member = TripMember(trip_id=trip_id, user_id=user_id, role=role)
        db.add(member)
        db.commit()
        db.refresh(member)
        return member

    def update_member_role(
        self, db: Session, *, member: TripMember, role: str
    ) -> TripMember:
        member.role = role
        db.add(member)
        db.commit()
        db.refresh(member)
        return member

    def remove_member(self, db: Session, *, member: TripMember) -> None:
        db.delete(member)
        db.commit()

    # Preference Survey Operations
    def upsert_preference(
        self, db: Session, *, trip_id: str, user_id: str, obj_in: PreferenceSubmit
    ) -> Preference:
        existing = (
            db.query(Preference)
            .filter(Preference.trip_id == trip_id, Preference.user_id == user_id)
            .first()
        )
        weights_dict = obj_in.category_weights.model_dump()

        if existing:
            existing.budget_min = obj_in.budget_min
            existing.budget_max = obj_in.budget_max
            existing.pace_preference = obj_in.pace_preference
            existing.category_weights = weights_dict
            existing.dietary_restrictions = obj_in.dietary_restrictions
            db.add(existing)
            db.commit()
            db.refresh(existing)
            return existing

        new_pref = Preference(
            trip_id=trip_id,
            user_id=user_id,
            budget_min=obj_in.budget_min,
            budget_max=obj_in.budget_max,
            pace_preference=obj_in.pace_preference,
            category_weights=weights_dict,
            dietary_restrictions=obj_in.dietary_restrictions,
        )
        db.add(new_pref)
        db.commit()
        db.refresh(new_pref)
        return new_pref

    def get_trip_preferences(self, db: Session, *, trip_id: str) -> List[Preference]:
        return db.query(Preference).filter(Preference.trip_id == trip_id).all()

    def build_group_preference_summary(
        self, db: Session, *, trip_id: str
    ) -> Dict[str, Any]:
        total_members = db.query(TripMember).filter(TripMember.trip_id == trip_id).count()
        prefs = self.get_trip_preferences(db, trip_id=trip_id)
        submitted_count = len(prefs)
        completion_rate = round((submitted_count / total_members * 100.0), 1) if total_members > 0 else 0.0

        if submitted_count == 0:
            return {
                "trip_id": trip_id,
                "total_members": total_members,
                "submitted_count": 0,
                "completion_rate_pct": completion_rate,
                "avg_budget_min": 0.0,
                "avg_budget_max": 50000.0,
                "dominant_pace": "MODERATE",
                "avg_category_weights": {
                    "culture": 0.2,
                    "nature": 0.2,
                    "spiritual": 0.2,
                    "adventure": 0.2,
                    "urban": 0.2,
                },
                "member_preferences": [],
            }

        avg_bmin = round(sum(p.budget_min for p in prefs) / submitted_count, 2)
        avg_bmax = round(sum(p.budget_max for p in prefs) / submitted_count, 2)
        pace_counts = Counter(p.pace_preference for p in prefs)
        dominant_pace = pace_counts.most_common(1)[0][0]

        categories = ["culture", "nature", "spiritual", "adventure", "urban"]
        avg_weights = {}
        for cat in categories:
            avg_weights[cat] = round(
                sum(float(p.category_weights.get(cat, 0.2)) for p in prefs) / submitted_count,
                3,
            )

        return {
            "trip_id": trip_id,
            "total_members": total_members,
            "submitted_count": submitted_count,
            "completion_rate_pct": completion_rate,
            "avg_budget_min": avg_bmin,
            "avg_budget_max": avg_bmax,
            "dominant_pace": dominant_pace,
            "avg_category_weights": avg_weights,
            "member_preferences": prefs,
        }


trip = CRUDTrip(Trip)
