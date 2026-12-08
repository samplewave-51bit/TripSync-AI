#!/usr/bin/env bash
set -e

echo "[TripSync AI] Running Alembic database migrations..."
python -m alembic -c backend/alembic.ini upgrade head

echo "[TripSync AI] Ensuring Indian destination catalog is seeded..."
python -m backend.app.db.seed

echo "[TripSync AI] Starting Uvicorn (single worker for 512 MB RAM Free Tier)..."
exec uvicorn backend.app.main:app --host 0.0.0.0 --port "${PORT:-8000}" --workers 1
