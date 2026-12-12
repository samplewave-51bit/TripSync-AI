# TripSync AI — Automated CI/CD & Quality Gates

**Pipeline File:** `.github/workflows/ci.yml`  
**Hosting Cost:** ₹0 (GitHub Actions Free Tier — 2,000 CI minutes/month for public/private repos)

---

## 1. Pipeline Architecture

Every `push` or `pull_request` targeting `main` triggers three coordinated jobs:

1. **`ml-and-backend-tests` (Python 3.11):**
   - Installs frozen dependencies from `requirements.txt` with pip caching.
   - Executes `alembic upgrade head` against an ephemeral SQLite test database to catch broken migrations.
   - Runs all **9 ML inference & latency tests** (`ml_pipeline.tests.test_inference`).
   - Runs all **26 Backend tests** (`backend/tests`: Health, Database/Seeding, Auth/JWT, Collaborative Trips/Preferences, AI Planning/Voting/Budget/Itinerary, OWASP Security/IDOR/Rate-Limiting, and Composite Index/Backup verification).

2. **`frontend-build` (Node.js 22):**
   - Runs `npm ci` with deterministic lockfile caching.
   - Compiles the production Vite + React + Tailwind CSS v4 + Leaflet bundle (`npm run build`).
   - Asserts `dist/index.html` and Cloudflare Pages `dist/_redirects` exist in the build output.

3. **`ci-status-gate`:**
   - Aggregates both jobs as a single required status check before merging or deploying to Render and Cloudflare Pages.
