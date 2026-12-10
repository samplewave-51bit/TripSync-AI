"""Add composite performance indexes for high-frequency queries

Revision ID: 002_performance_indexes
Revises: 001_initial_schema
Create Date: 2026-12-10 15:35:00.000000

"""
from typing import Sequence, Union
from alembic import op

# revision identifiers, used by Alembic.
revision: str = '002_performance_indexes'
down_revision: Union[str, None] = '001_initial_schema'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_index('ix_attractions_state_rating', 'attractions', ['state', 'rating'])
    op.create_index('ix_attractions_coords', 'attractions', ['latitude', 'longitude'])
    op.create_index('ix_trip_members_user_trip', 'trip_members', ['user_id', 'trip_id'])
    op.create_index('ix_recommendations_trip_rank', 'recommendations', ['trip_id', 'rank'])
    op.create_index('ix_budget_items_trip_created', 'budget_items', ['trip_id', 'created_at'])
    op.create_index('ix_itinerary_days_trip_day', 'itinerary_days', ['trip_id', 'day_number'])


def downgrade() -> None:
    op.drop_index('ix_itinerary_days_trip_day', table_name='itinerary_days')
    op.drop_index('ix_budget_items_trip_created', table_name='budget_items')
    op.drop_index('ix_recommendations_trip_rank', table_name='recommendations')
    op.drop_index('ix_trip_members_user_trip', table_name='trip_members')
    op.drop_index('ix_attractions_coords', table_name='attractions')
    op.drop_index('ix_attractions_state_rating', table_name='attractions')
