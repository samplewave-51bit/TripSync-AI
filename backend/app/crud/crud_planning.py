"""
TripSync AI - Planning, Recommendations, Voting, Budget & Itinerary Repository
"""

from collections import defaultdict
from typing import Any, Dict, List, Optional
from sqlalchemy.orm import Session, joinedload

from backend.app.models.destination import Attraction
from backend.app.models.planning import (
    BudgetItem,
    ItineraryDay,
    ItineraryItem,
    Recommendation,
    Vote,
)
from backend.app.models.trip import TripMember
from backend.app.schemas.planning import BudgetItemCreate, ItineraryItemCreate, ItineraryItemUpdate, VoteSubmit


class CRUDPlanning:
    """Repository managing AI recommendation snapshots, votes, budgets, and itineraries."""

    # --- Recommendations ---
    def save_recommendations(
        self, db: Session, *, trip_id: str, recs_data: List[Dict[str, Any]]
    ) -> List[Recommendation]:
        """Replaces trip's recommendation snapshot with newly generated rankings."""
        db.query(Recommendation).filter(Recommendation.trip_id == trip_id).delete()
        created = []
        for item in recs_data:
            rec = Recommendation(
                trip_id=trip_id,
                attraction_id=item["attraction_id"],
                group_score=item["group_score"],
                lowest_member_score=item["lowest_member_score"],
                agreement_index=item["agreement_index"],
                rank=item["rank"],
                explanation_breakdown=item["explanation_breakdown"],
            )
            db.add(rec)
            created.append(rec)
        db.commit()
        for r in created:
            db.refresh(r)
        return created

    def get_recommendations(self, db: Session, *, trip_id: str) -> List[Recommendation]:
        return (
            db.query(Recommendation)
            .filter(Recommendation.trip_id == trip_id)
            .options(joinedload(Recommendation.attraction))
            .order_by(Recommendation.rank.asc())
            .all()
        )

    # --- Votes ---
    def upsert_vote(
        self, db: Session, *, trip_id: str, user_id: str, obj_in: VoteSubmit
    ) -> Vote:
        existing = (
            db.query(Vote)
            .filter(
                Vote.trip_id == trip_id,
                Vote.user_id == user_id,
                Vote.target_type == obj_in.target_type,
                Vote.target_id == obj_in.target_id,
            )
            .first()
        )
        if existing:
            existing.vote_value = obj_in.vote_value
            db.add(existing)
            db.commit()
            db.refresh(existing)
            return existing

        vote = Vote(
            trip_id=trip_id,
            user_id=user_id,
            target_type=obj_in.target_type,
            target_id=obj_in.target_id,
            vote_value=obj_in.vote_value,
        )
        db.add(vote)
        db.commit()
        db.refresh(vote)
        return vote

    def get_vote_tallies(
        self, db: Session, *, trip_id: str, current_user_id: str
    ) -> List[Dict[str, Any]]:
        votes = db.query(Vote).filter(Vote.trip_id == trip_id).all()
        tallies: Dict[tuple, Dict[str, Any]] = defaultdict(
            lambda: {"upvotes": 0, "downvotes": 0, "net_score": 0, "user_vote": None}
        )
        for v in votes:
            key = (v.target_type, v.target_id)
            if v.vote_value > 0:
                tallies[key]["upvotes"] += 1
            elif v.vote_value < 0:
                tallies[key]["downvotes"] += 1
            tallies[key]["net_score"] += v.vote_value
            if v.user_id == current_user_id:
                tallies[key]["user_vote"] = v.vote_value

        result = [
            {
                "target_type": k[0],
                "target_id": k[1],
                **vals,
            }
            for k, vals in tallies.items()
        ]
        result.sort(key=lambda x: x["net_score"], reverse=True)
        return result

    # --- Budget ---
    def create_budget_item(
        self, db: Session, *, trip_id: str, user_id: str, obj_in: BudgetItemCreate
    ) -> BudgetItem:
        item = BudgetItem(
            trip_id=trip_id,
            created_by=user_id,
            category=obj_in.category,
            title=obj_in.title.strip(),
            estimated_cost=obj_in.estimated_cost,
            actual_cost=obj_in.actual_cost,
            split_method=obj_in.split_method,
        )
        db.add(item)
        db.commit()
        db.refresh(item)
        return item

    def get_budget_summary(self, db: Session, *, trip_id: str) -> Dict[str, Any]:
        member_count = max(
            1, db.query(TripMember).filter(TripMember.trip_id == trip_id).count()
        )
        items = (
            db.query(BudgetItem)
            .filter(BudgetItem.trip_id == trip_id)
            .order_by(BudgetItem.created_at.desc())
            .all()
        )
        total_est = round(sum(i.estimated_cost for i in items), 2)
        total_act = round(sum(i.actual_cost for i in items), 2)
        return {
            "trip_id": trip_id,
            "member_count": member_count,
            "total_estimated": total_est,
            "total_actual": total_act,
            "per_person_estimated": round(total_est / member_count, 2),
            "per_person_actual": round(total_act / member_count, 2),
            "items": items,
        }

    def delete_budget_item(
        self, db: Session, *, trip_id: str, item_id: str
    ) -> bool:
        item = (
            db.query(BudgetItem)
            .filter(BudgetItem.id == item_id, BudgetItem.trip_id == trip_id)
            .first()
        )
        if not item:
            return False
        db.delete(item)
        db.commit()
        return True

    # --- Itinerary ---
    def add_itinerary_item(
        self, db: Session, *, trip_id: str, obj_in: ItineraryItemCreate
    ) -> ItineraryItem:
        day = (
            db.query(ItineraryDay)
            .filter(
                ItineraryDay.trip_id == trip_id,
                ItineraryDay.day_number == obj_in.day_number,
            )
            .first()
        )
        if not day:
            day = ItineraryDay(
                trip_id=trip_id,
                day_number=obj_in.day_number,
                date=obj_in.date,
            )
            db.add(day)
            db.flush()

        item = ItineraryItem(
            itinerary_day_id=day.id,
            attraction_id=obj_in.attraction_id,
            start_time=obj_in.start_time,
            end_time=obj_in.end_time,
            sort_order=obj_in.sort_order,
            notes=obj_in.notes,
        )
        db.add(item)
        db.commit()
        db.refresh(item)
        return item

    def get_itinerary(self, db: Session, *, trip_id: str) -> List[ItineraryDay]:
        return (
            db.query(ItineraryDay)
            .filter(ItineraryDay.trip_id == trip_id)
            .options(joinedload(ItineraryDay.items).joinedload(ItineraryItem.attraction))
            .order_by(ItineraryDay.day_number.asc())
            .all()
        )

    def update_itinerary_item(
        self, db: Session, *, trip_id: str, item_id: str, obj_in: ItineraryItemUpdate
    ) -> Optional[ItineraryItem]:
        item = (
            db.query(ItineraryItem)
            .join(ItineraryDay, ItineraryItem.itinerary_day_id == ItineraryDay.id)
            .filter(ItineraryItem.id == item_id, ItineraryDay.trip_id == trip_id)
            .first()
        )
        if not item:
            return None

        if obj_in.day_number is not None:
            target_day = (
                db.query(ItineraryDay)
                .filter(
                    ItineraryDay.trip_id == trip_id,
                    ItineraryDay.day_number == obj_in.day_number,
                )
                .first()
            )
            if not target_day:
                target_day = ItineraryDay(trip_id=trip_id, day_number=obj_in.day_number)
                db.add(target_day)
                db.flush()
            item.itinerary_day_id = target_day.id

        if obj_in.start_time is not None:
            item.start_time = obj_in.start_time
        if obj_in.end_time is not None:
            item.end_time = obj_in.end_time
        if obj_in.sort_order is not None:
            item.sort_order = obj_in.sort_order
        if obj_in.notes is not None:
            item.notes = obj_in.notes

        db.add(item)
        db.commit()
        db.refresh(item)
        return item

    def delete_itinerary_item(
        self, db: Session, *, trip_id: str, item_id: str
    ) -> bool:
        item = (
            db.query(ItineraryItem)
            .join(ItineraryDay, ItineraryItem.itinerary_day_id == ItineraryDay.id)
            .filter(ItineraryItem.id == item_id, ItineraryDay.trip_id == trip_id)
            .first()
        )
        if not item:
            return False
        db.delete(item)
        db.commit()
        return True

    def replace_itinerary_with_plan(
        self, db: Session, *, trip_id: str, days_data: List[Dict[str, Any]]
    ) -> None:
        """Replaces the trip's itinerary with an auto-generated multi-day plan."""
        existing_days = db.query(ItineraryDay).filter(ItineraryDay.trip_id == trip_id).all()
        for d in existing_days:
            db.delete(d)
        db.flush()

        for day_info in days_data:
            day = ItineraryDay(
                trip_id=trip_id,
                day_number=day_info["day_number"],
            )
            db.add(day)
            db.flush()
            for idx, stop in enumerate(day_info["stops"], start=1):
                item = ItineraryItem(
                    itinerary_day_id=day.id,
                    attraction_id=stop["attraction_id"],
                    start_time=stop["start_time"],
                    end_time=stop["end_time"],
                    sort_order=idx,
                    notes=f"Auto-planned ({stop['best_time_to_visit']})",
                )
                db.add(item)
        db.commit()


planning = CRUDPlanning()
