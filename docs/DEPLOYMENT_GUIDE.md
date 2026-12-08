# TripSync AI — Zero-Cost (₹0) Deployment & Operations Guide

This guide documents how to run **TripSync AI** locally and deploy the complete **Milestone 1 MVP** to production at **₹0/month** using verified free-tier infrastructure:
- **Database:** Supabase Free Tier (PostgreSQL 15+)
- **Backend + ML Engine:** Render Free Web Service (512 MB RAM, Python 3.11)
- **Frontend SPA:** Cloudflare Pages Free Tier (Unlimited static bandwidth)
- **Interactive Maps:** OpenStreetMap + Leaflet.js (Zero API key required)

---

## 1. Local Development Quickstart

### 1.1 Backend + ML Engine
```powershell
# From repository root (C:\Projects\TripSync-AI)
.venv\Scripts\python -m alembic -c backend/alembic.ini upgrade head
.venv\Scripts\python -m backend.app.db.seed
.venv\Scripts\python -m uvicorn backend.app.main:app --reload --port 8000
```
- Swagger UI: `http://127.0.0.1:8000/api/v1/docs`
- Health Probe: `http://127.0.0.1:8000/api/v1/health`

### 1.2 Frontend SPA
```powershell
cd frontend
npm install
npm run dev
```
- App URL: `http://localhost:5173` (Vite proxies `/api` to `http://127.0.0.1:8000`).

### 1.3 Running Automated Verification
```powershell
# ML Inference & Latency Tests (9 tests)
.venv\Scripts\python -m unittest ml_pipeline.tests.test_inference

# Backend API, Auth, DB & Planning Tests (20 tests)
.venv\Scripts\python -m unittest discover -s backend/tests

# Frontend Production Bundle Check
cd frontend ; npm run build
```

---

## 2. Production Cloud Deployment (₹0 Budget)

### Step 1: Database on Supabase (Free Tier)
1. Create a new project in [Supabase](https://supabase.com/).
2. Navigate to **Project Settings → Database → Connection String (URI)**.
3. Copy the PostgreSQL connection string (`postgresql://postgres:[PASSWORD]@db.[PROJECT].supabase.co:5432/postgres`).

### Step 2: Backend + ML Engine on Render (Free Web Service)
1. Connect this GitHub repository in [Render](https://render.com/) using **Blueprint** (`backend/render.yaml`) or create a **Web Service**:
   - **Runtime:** Python 3.11.13
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `bash backend/start.sh`
   - **Health Check Path:** `/api/v1/health`
2. Set Environment Variables in Render:
   - `ENVIRONMENT`: `production`
   - `DEBUG`: `false`
   - `DATABASE_URL`: Your Supabase PostgreSQL URI
   - `SECRET_KEY`: Auto-generated 32+ byte random secret
   - `CORS_ORIGINS`: `https://<your-pages-project>.pages.dev,http://localhost:5173`
3. On first boot, `backend/start.sh` automatically runs Alembic migrations, seeds all **323 Indian tourist destinations**, pre-warms the **$0.67 KB** Ridge champion model, and launches Uvicorn with `--workers 1` (staying safely under 512 MB RAM).

### Step 3: Frontend SPA on Cloudflare Pages (Free Tier)
1. Connect this GitHub repository in [Cloudflare Pages](https://pages.cloudflare.com/).
2. Configure build settings:
   - **Root Directory:** `frontend`
   - **Build Command:** `npm run build`
   - **Build Output Directory:** `dist`
3. Add Environment Variable:
   - `VITE_API_BASE_URL`: `https://<your-render-service>.onrender.com/api/v1`
4. `frontend/public/_redirects` (`/* /index.html 200`) automatically enables client-side React Router deep-linking.

---

## 3. Post-Deployment Verification Checklist
- [ ] `GET https://<render-url>/api/v1/health` returns `"status": "healthy"`, `"database": {"is_healthy": true}`, and `"ml_engine": {"catalog_destinations": 323}`.
- [ ] Register a new account on the Cloudflare Pages URL and verify JWT login persistence.
- [ ] Create a trip, copy the `TS-XXXXXX` invite code, and join from a second account.
- [ ] Submit 5D preferences, generate AI recommendations, vote, inspect the India Leaflet map, schedule an itinerary stop, and add an expense in ₹ INR.
