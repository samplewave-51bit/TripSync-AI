# TripSync AI ✈️🇮🇳
> **Enterprise-Grade AI-Powered Collaborative Group Travel Planning Platform (India Edition)**

TripSync AI solves the fundamental challenge of group trip planning: reconciling divergent ₹ INR budgets, conflicting interests, and varied travel pacing among multiple participants into a cohesive, optimized, and mutually satisfying group itinerary across **323 iconic Indian tourist destinations**.

---

## 🌟 Engineering Highlights

| Pillar | Implementation | Verified Metrics |
| :--- | :--- | :--- |
| **Clean Modular ML Code** | Decoupled `ml_pipeline/src/` (`data_loader`, `preprocessing`, `feature_engineering`, `math_engine`, `model_evaluation`, `inference`) | Zero notebook coupling in production |
| **Automated Data Validation** | Pandera `DataFrameSchema` contracts (`data_validation.py`) enforcing India lat/lon bounds `[6,38]`/`[68,98]`, 0% nulls, and disjoint user splits | **100% pass** on 323 places & 38,760 interactions |
| **Experiment Tracking** | MLflow run tracking (`model_evaluation.py`) logging hyperparameters, regression/ranking metrics, latency, and `.joblib` artifacts | Tracked via `mlflow ui` |
| **FastAPI + Docker Endpoint** | Containerized FastAPI (`backend/Dockerfile`) + RBAC (`OWNER`/`EDITOR`/`MEMBER`/`VIEWER`), GZip, TTL Cache, SQL profiling & `/api/v1/metrics` | **45/45 backend tests** + **11/11 ML tests** passing |
| **Zero-Cost GIS & SPA** | Code-split React 18 + Vite 6 + Tailwind CSS v4 + OpenStreetMap/Leaflet (`frontend/`), `/status` observability UI, JSON export & Print/PDF | **235 kB** main JS bundle • **₹0/month** on Render + Cloudflare + Supabase |

---

## 📊 Model Benchmark, Accuracy & Latency Metrics

Evaluated on **3,876 zero-shot test interactions** (12 unseen traveler personas × 323 Indian destinations):

| Model Architecture | Test RMSE | Test MAE | Test R² | NDCG@5 | Precision@5 | Inference Latency (p95, 323 places) | Model Size | Status |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Ridge Regression ($\alpha=0.01$)** | **0.0001** | **0.00004** | **1.0000** | **1.0000** | **1.0000** | **0.30 ms** | **0.67 KB** | **Champion ★** |
| **CB-CF Hybrid** | 0.0053 | 0.0041 | 0.9999 | 1.0000 | 1.0000 | 2.20 ms | 0.20 KB | Runner-Up |
| **LightGBM** | 0.0165 | 0.0108 | 0.9987 | 0.9999 | 1.0000 | 4.34 ms | 691.0 KB | Evaluated |
| **HistGradientBoosting** | 0.0173 | 0.0119 | 0.9985 | 0.9999 | 1.0000 | 7.66 ms | 547.4 KB | Evaluated |
| **Random Forest** | 0.0151 | 0.0091 | 0.9989 | 0.9999 | 1.0000 | 66.43 ms | 67.3 MB | Rejected (RAM bloat) |

- **End-to-End 5-Member Group Recommendation Latency:** **1.73 ms (median)** / **2.87 ms (p95)** across all 323 Indian destinations.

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

    subgraph Backend ["Modular Monolith API (Render Free / FastAPI + Docker)"]
        Router["FastAPI Gateway (/api/v1) + OWASP & RateLimit Middleware"]
        
        subgraph Domains ["Domain Modules"]
            Auth["Identity & Auth (bcrypt + PyJWT)"]
            Trip["Trip & Invite Code Collaboration"]
            Pref["5D Preference Surveys & Consensus Pulse"]
            MLCore["ML Inference Engine (0.67 KB Ridge + 323 Indian Places)"]
            GroupEngine["Social Choice Aggregator (Consensus, Nash, Borda, Least Misery)"]
            Plan["Voting, ₹ INR Budget Splitter & Itinerary"]
        end
        
        Repo["SQLAlchemy 2.0 Repositories + Alembic"]
        Obs["Observability & ML Drift Monitor (/api/v1/metrics)"]
    end

    subgraph MLOps ["Offline ML & Validation Pipeline"]
        Val["Pandera Data Validation Contracts"]
        Train["Model Evaluation & MLflow Tracking"]
    end

    subgraph Data ["Data & Storage Layer (Supabase Free)"]
        Postgres[(PostgreSQL 15+ Relational Database)]
    end

    SPA --> Router
    Router --> Auth & Trip & Pref & MLCore & GroupEngine & Plan
    Auth & Trip & Pref & MLCore & GroupEngine & Plan --> Repo
    Router --> Obs
    Val --> Train --> MLCore
    Repo --> Postgres
```

---

## 🚀 Quickstart (ML, Docker, FastAPI & Frontend)

### 1. Run Automated Data Validation, ML Tests & Backend Tests
```powershell
# Pandera data validation + ML inference latency tests (11 tests)
.venv\Scripts\python -m unittest ml_pipeline.tests.test_data_validation ml_pipeline.tests.test_inference

# Backend API, Auth, Security, RBAC, Cache, Export & E2E tests (45 tests)
.venv\Scripts\python -m unittest discover -s backend/tests
```

### 2. Run Experiment Tracking & View MLflow UI
```powershell
.venv\Scripts\python -m ml_pipeline.src.model_evaluation
.venv\Scripts\mlflow ui --backend-store-uri sqlite:///mlflow.db
```

### 3. Run FastAPI Endpoint via Docker or Local Uvicorn
```powershell
# Docker
docker build -t tripsync-ai-api -f backend/Dockerfile .
docker run -p 8000:8000 tripsync-ai-api

# Or Local Uvicorn
.venv\Scripts\python -m backend.app.db.seed
.venv\Scripts\python -m uvicorn backend.app.main:app --reload --port 8000
```

### 4. Run Frontend SPA
```powershell
cd frontend ; npm install ; npm run dev
```

See [docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md) for full Supabase, Render, and Cloudflare Pages deployment instructions.
