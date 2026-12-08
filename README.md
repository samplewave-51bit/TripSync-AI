# TripSync AI ✈️🇮🇳
> **Enterprise-Grade AI-Powered Collaborative Group Travel Planning Platform (India Edition)**

TripSync AI solves the fundamental challenge of group trip planning: reconciling divergent ₹ INR budgets, conflicting interests, and varied travel pacing among multiple participants into a cohesive, optimized, and mutually satisfying group itinerary across **323 iconic Indian tourist destinations**.

---

## 🌟 Milestone 1 MVP Status: **Complete**

| Component | Status | Verification |
| :--- | :--- | :--- |
| **Indian Tourism Dataset & Geocoding** | ✅ Complete | 323 attractions across 33 States/UTs & 213 cities (0 nulls) |
| **ML Recommendation Engine** | ✅ Complete | Tuned Ridge (`RMSE=0.0001`, `NDCG@5=1.0000`, `0.67 KB`, **9/9 tests passing**) |
| **FastAPI + SQLAlchemy 2.0 Backend** | ✅ Complete | JWT Auth, Trips, Surveys, Social Choice AI, Voting, Budget, Itinerary (**20/20 tests passing**) |
| **React 18 + Vite + Tailwind + Leaflet UI** | ✅ Complete | Auth, Dashboard, 5D Sliders, AI Picks, India OpenStreetMap, Itinerary & ₹ Splitter |
| **Zero-Cost Cloud Deployment Config** | ✅ Complete | Render Free (`render.yaml`), Cloudflare Pages (`wrangler.toml`, `_redirects`), Supabase PG15 |

---

## 🏛️ System Architecture

TripSync AI is implemented as a **Domain-Centric Modular Monolith** designed for high cohesion, low coupling, and strict **₹0/month** free-tier hosting.

```mermaid
flowchart TD
    subgraph Client ["Frontend Client (Cloudflare Pages)"]
        SPA["React 18 + Vite + Tailwind CSS v4"]
        State["Axios + JWT Interceptors"]
        GIS["Leaflet.js + OpenStreetMap (India)"]
    end

    subgraph Backend ["Modular Monolith API (Render Free / FastAPI)"]
        Router["FastAPI Gateway (/api/v1)"]
        
        subgraph Domains ["Domain Modules"]
            Auth["Identity & Auth (bcrypt + PyJWT)"]
            Trip["Trip & Invite Code Collaboration"]
            Pref["5D Preference Surveys & Consensus Pulse"]
            MLCore["ML Inference Engine (Ridge + 323 Indian Places)"]
            GroupEngine["Social Choice Aggregator (Consensus, Nash, Borda, Least Misery)"]
            Plan["Voting, ₹ INR Budget Splitter & Itinerary"]
        end
        
        Repo["SQLAlchemy 2.0 Repositories + Alembic"]
    end

    subgraph Data ["Data & Storage Layer (Supabase Free)"]
        Postgres[(PostgreSQL 15+ Relational Database)]
    end

    SPA --> Router
    Router --> Auth & Trip & Pref & MLCore & GroupEngine & Plan
    Auth & Trip & Pref & MLCore & GroupEngine & Plan --> Repo
    Repo --> Postgres
```

---

## 🛠️ Technology Stack

| Domain | Technology | Justification |
| :--- | :--- | :--- |
| **Frontend** | React 18, Vite 6, Tailwind CSS v4, Leaflet.js, Axios | Fast client-side rendering, minimal bundle size, zero-cost OpenStreetMap GIS. |
| **Backend** | Python 3.11, FastAPI, Pydantic v2, SQLAlchemy 2.0, Alembic | Strict schema validation, clean ORM migrations, auto-generated OpenAPI docs. |
| **Machine Learning** | NumPy, Pandas, Scikit-Learn, LightGBM, Joblib | Sub-3ms group inference, $0.67\text{ KB}$ serialized model, zero RAM bloat. |
| **Database** | PostgreSQL 15+ (Supabase Free) / SQLite (Local Dev) | ACID compliance, cascade integrity, JSON flexibility for preference weights. |
| **DevOps & Hosting** | Docker, Render (`render.yaml`), Cloudflare Pages (`wrangler.toml`) | Strict ₹0 budget constraint, automated boot migrations & catalog seeding. |

---

## 🚀 Quickstart

See [docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md) for full local and cloud deployment instructions.

```powershell
# 1. Run all ML & Backend tests (29 tests total)
.venv\Scripts\python -m unittest ml_pipeline.tests.test_inference
.venv\Scripts\python -m unittest discover -s backend/tests

# 2. Start Backend API (http://127.0.0.1:8000/api/v1/docs)
.venv\Scripts\python -m backend.app.db.seed
.venv\Scripts\python -m uvicorn backend.app.main:app --reload --port 8000

# 3. Start Frontend SPA (http://localhost:5173)
cd frontend ; npm install ; npm run dev
```

---

## 📅 35-Day Development Roadmap

| Phase | Milestone | Target Day | Status |
| :--- | :--- | :--- | :--- |
| **Phase 1** | **Working MVP & Deployment Readiness** | **Day 18** | ✅ **Completed** |
| **Phase 2** | **Enterprise Production Engineering** (OWASP Hardening, CI/CD, Observability, ML Drift, Load Testing) | **Day 35** | 🔜 Next |
