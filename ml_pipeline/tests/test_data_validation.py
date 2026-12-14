"""
TripSync AI - Automated Data Validation Unit Tests
"""

import unittest
import pandas as pd
import pandera.errors as pa_errors

from ml_pipeline.src.data_validation import (
    FEATURE_MATRIX_SCHEMA,
    PLACES_CLEANED_SCHEMA,
    validate_all_pipeline_datasets,
)


class TestDataValidation(unittest.TestCase):
    """Validates Pandera data contracts and leakage-free split invariants."""

    def test_01_validate_all_pipeline_datasets(self):
        """Runs full Pandera schema validation on cleaned catalog and Parquet feature splits."""
        report = validate_all_pipeline_datasets()
        self.assertEqual(report["status"], "PASSED")
        self.assertEqual(report["places_validated"], 323)
        self.assertEqual(report["train_rows"], 31008)
        self.assertEqual(report["val_rows"], 3876)
        self.assertEqual(report["test_rows"], 3876)

    def test_02_rejects_out_of_bounds_coordinates(self):
        """Verifies Pandera schema rejects coordinates outside India's bounding box."""
        bad_df = pd.DataFrame([
            {
                "place_id": 999,
                "name": "Invalid Location",
                "zone": "Foreign",
                "state": "Nowhere",
                "city": "Atlantis",
                "type": "Beach",
                "time_needed_hrs": 2.0,
                "rating": 4.5,
                "entrance_fee_inr": 0.0,
                "reviews_lakhs": 1.0,
                "latitude": -8.4095,    # Outside India [6, 38]
                "longitude": 115.1889,  # Outside India [68, 98]
                "theme_culture_heritage": 0.2,
                "theme_nature_wildlife": 0.8,
                "theme_spiritual_religious": 0.0,
                "theme_adventure_outdoor": 0.5,
                "theme_urban_entertainment": 0.1,
            }
        ])
        with self.assertRaises(pa_errors.SchemaErrors):
            PLACES_CLEANED_SCHEMA.validate(bad_df, lazy=True)


if __name__ == "__main__":
    unittest.main()
