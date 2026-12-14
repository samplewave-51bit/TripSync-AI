"""
TripSync AI - Automated Data Validation Contracts (Pandera)
Enforces strict schema, type, nullability, India geospatial bounds, and leakage-free
split invariants across raw/processed catalogs and engineered feature matrices.
"""

from pathlib import Path
from typing import Any, Dict
import pandas as pd
import pandera.pandas as pa
from pandera.pandas import Check, Column, DataFrameSchema

BASE_DIR = Path(__file__).resolve().parent.parent
PROCESSED_DIR = BASE_DIR / "data" / "processed"

# Schema for cleaned Indian destination catalog (places_cleaned.csv)
PLACES_CLEANED_SCHEMA = DataFrameSchema(
    {
        "place_id": Column(int, Check.ge(1), unique=True, nullable=False),
        "name": Column(str, Check.str_length(min_value=2), nullable=False),
        "zone": Column(str, nullable=False),
        "state": Column(str, nullable=False),
        "city": Column(str, nullable=False),
        "type": Column(str, nullable=False),
        "time_needed_hrs": Column(float, Check.in_range(0.25, 24.0), nullable=False),
        "rating": Column(float, Check.in_range(1.0, 5.0), nullable=False),
        "entrance_fee_inr": Column(float, Check.ge(0.0), nullable=False),
        "reviews_lakhs": Column(float, Check.ge(0.0), nullable=False),
        "latitude": Column(float, Check.in_range(6.0, 38.0), nullable=False),   # India Lat bounds
        "longitude": Column(float, Check.in_range(68.0, 98.0), nullable=False), # India Lon bounds
        "theme_culture_heritage": Column(float, Check.in_range(0.0, 1.0), nullable=False),
        "theme_nature_wildlife": Column(float, Check.in_range(0.0, 1.0), nullable=False),
        "theme_spiritual_religious": Column(float, Check.in_range(0.0, 1.0), nullable=False),
        "theme_adventure_outdoor": Column(float, Check.in_range(0.0, 1.0), nullable=False),
        "theme_urban_entertainment": Column(float, Check.in_range(0.0, 1.0), nullable=False),
    },
    strict=False,
    coerce=True,
)

# Schema for engineered pairwise user-destination interaction tensors (*.parquet)
FEATURE_MATRIX_SCHEMA = DataFrameSchema(
    {
        "persona_id": Column(int, Check.ge(1), nullable=False),
        "place_id": Column(int, Check.ge(1), nullable=False),
        "cosine_thematic_affinity": Column(float, Check.in_range(0.0, 1.0001), nullable=False),
        "dot_product_utility": Column(float, Check.ge(0.0), nullable=False),
        "budget_compatibility": Column(float, Check.in_range(0.0, 1.0001), nullable=False),
        "pacing_alignment": Column(float, Check.in_range(0.0, 1.0001), nullable=False),
        "bayes_rating_prior": Column(float, Check.in_range(1.0, 5.0), nullable=False),
        "destination_duration_hrs": Column(float, Check.in_range(0.25, 24.0), nullable=False),
        "user_budget_tier": Column(int, Check.isin([0, 1, 2]), nullable=False),
        "user_pacing_pref": Column(int, Check.isin([0, 1, 2]), nullable=False),
        "target_affinity_score": Column(float, Check.in_range(1.0, 5.0), nullable=False),
    },
    strict=False,
    coerce=True,
)


def validate_all_pipeline_datasets() -> Dict[str, Any]:
    """
    Validates cleaned Indian catalog and all train/val/test feature Parquet splits,
    and verifies zero user-level data leakage across splits.
    """
    places_path = PROCESSED_DIR / "places_cleaned.csv"
    train_path = PROCESSED_DIR / "train_features.parquet"
    val_path = PROCESSED_DIR / "val_features.parquet"
    test_path = PROCESSED_DIR / "test_features.parquet"

    places_df = pd.read_csv(places_path)
    PLACES_CLEANED_SCHEMA.validate(places_df, lazy=True)

    train_df = pd.read_parquet(train_path)
    val_df = pd.read_parquet(val_path)
    test_df = pd.read_parquet(test_path)

    FEATURE_MATRIX_SCHEMA.validate(train_df, lazy=True)
    FEATURE_MATRIX_SCHEMA.validate(val_df, lazy=True)
    FEATURE_MATRIX_SCHEMA.validate(test_df, lazy=True)

    # Leakage invariant: persona_id sets must be strictly disjoint across splits
    train_users = set(train_df["persona_id"].unique())
    val_users = set(val_df["persona_id"].unique())
    test_users = set(test_df["persona_id"].unique())

    if train_users & val_users or train_users & test_users or val_users & test_users:
        raise ValueError("Data leakage detected: persona_id overlap across train/val/test splits!")

    return {
        "places_validated": len(places_df),
        "train_rows": len(train_df),
        "val_rows": len(val_df),
        "test_rows": len(test_df),
        "disjoint_users": {
            "train": len(train_users),
            "val": len(val_users),
            "test": len(test_users),
        },
        "status": "PASSED",
    }


if __name__ == "__main__":
    report = validate_all_pipeline_datasets()
    print("Pandera Data Validation Report:", report)
