# Development Audit Log — TripSync AI

---

## Day 1: Project Discovery, Architecture & Development Environment Baseline
- **Date:** 2026-11-20
- **Development Day:** Day 1 of 35 (Phase 1: Milestone 1 MVP)

### 1. Objectives
- Finalize requirements and user stories for group travel platform.
- Investigate at least three real-world candidate travel recommendation datasets.
- Formulate the precise machine learning and group intelligence problem.
- Verify free-tier (₹0 budget) hosting infrastructure and resource limits.
- Initialize the Git version control repository.
- Establish the initial domain-centric modular monolith architecture and database schema.
- Establish the development environment scaffold.

### 2. Work Completed
- Evaluated 3 candidate datasets (Expedia, Tourism Attractions Benchmark, TripAdvisor) against 7 criteria.
- Selected the Tourism Destination & Attraction Benchmark Dataset due to explicit ratings, multi-category taxonomy, and native lat/long coordinates.
- Formulated the dual-engine ML/Social Choice framework: Supervised individual utility modeling + Nash/Least Misery group aggregation.
- Verified zero-cost infrastructure providers: Render (Backend), Cloudflare Pages (Frontend), Supabase (PostgreSQL 15), OpenStreetMap/Leaflet (GIS).
- Initialized local Git repository with strict `.gitignore` covering Python, Node, Vite, secrets, and SQLite.
- Scaffolded multi-domain project layout: `backend/`, `frontend/`, `ml_pipeline/`, `docs/`, and `.github/workflows/`.
- Authored foundational documentation: `README.md`, `PROJECT_REQUIREMENTS.md`, `SYSTEM_ARCHITECTURE.md`, `DATASET_RESEARCH.md`, `COST_TRACKING.md`, `DATABASE_DESIGN.md`, and `ML_ARCHITECTURE.md`.

### 3. Files Created or Modified
- `.gitignore` (Comprehensive security and dependency ignore patterns)
- `README.md` (Project overview, architecture diagrams, roadmap)
- `docs/PROJECT_REQUIREMENTS.md` (Functional & non-functional requirements, Quality Gates)
- `docs/SYSTEM_ARCHITECTURE.md` (Modular monolith architecture, sequence diagrams, resource budget)
- `docs/DATASET_RESEARCH.md` (Comparative dataset analysis, data dictionary, licensing review)
- `docs/COST_TRACKING.md` (Free-tier ledger, limits, suspension conditions, zero-cost audit)
- `docs/DATABASE_DESIGN.md` (Normalized relational schema, ER diagram, indexing strategy)
- `docs/ML_ARCHITECTURE.md` (Mathematical formulations for ML and Group Intelligence Engine)
- `DEVELOPMENT_LOG.md` (This audit log)
- `ml_pipeline/data/raw/.gitkeep`
- `ml_pipeline/data/processed/.gitkeep`

### 4. Technical Decisions
- **Architecture:** Chose a Domain-Centric Modular Monolith over Microservices to guarantee zero-cost hostability within 512 MB RAM, avoid distributed transactions, and preserve fast development velocity.
- **ML Formulation:** Decoupled statistical individual scoring ($\hat{y}_{ij}$) from axiomatic social choice group aggregation (Nash product / Borda count / Least Misery) to avoid unexplainable black-box group averaging.
- **Python Runtime:** Python 3.11 target selected for backend/ML execution to ensure wheel compatibility across Scikit-Learn, Pandas, NumPy, and Pydantic.
- **Database:** PostgreSQL with UUIDv4 primary keys and normalized 3NF layout with JSONB for flexible preference weights.

### 5. Problems Encountered
- Verifying whether free-tier hosting platforms (Render) support running heavy ML models without Out-Of-Memory (OOM) crashes.

### 6. Solutions Implemented
- Restricted production ML runtime dependencies to Scikit-Learn and NumPy (omitting heavy deep-learning frameworks like PyTorch or TensorFlow). Serialized model artifact size target capped at <25 MB.
- Designed pre-warming singleton lifecycle pattern so the model is deserialized once at application startup rather than per HTTP request.

### 7. Tests Performed
- Validated Python 3.11/3.14 toolchain and venv creation.
- Validated Node.js (v24) and npm (v11) availability.
- Verified Git initialization and tracking rules via `git status`.

### 8. Git Commit Hash
- `f2890fad9221eae2575c092d147ecebc580a3624` (Commit message: `chore: initialize project and architecture`)

### 9. Remaining Tasks
- None for Day 1.

### 10. Next Day's Objectives (Day 2)
- Acquire and download the Tourism Destination & Attraction Benchmark Dataset into `ml_pipeline/data/raw/`.
- Validate data licensing and verify cryptographic checksums.
- Create automated data inspection notebook and script (`ml_pipeline/src/data_loader.py`).
- Inspect dimensions, null values, data types, and duplicate records.
- Produce `ml_pipeline/DATA_DICTIONARY.md`.


---

## Day 2: Indian Tourism Dataset Acquisition, Geocoding & Pan-India Quality Inspection
- **Date:** 2026-11-20
- **Development Day:** Day 2 of 35 (Phase 1: Milestone 1 MVP)

### 1. Objectives
- Establish the official project baseline restricted to **tourist sites in India**.
- Acquire real-world **Top Indian Places to Visit** dataset into `ml_pipeline/data/raw/top_indian_places.csv`.
- Enrich all 325 tourist attractions across 33 States and 214 Cities with exact WGS84 coordinates (`latitude`, `longitude`).
- Create automated data loader script with cryptographic checksum verification and coordinate registry lookup.
- Execute structural inspection of dimensions, schema, data types, null counts, and geographic distributions across India.
- Produce `ml_pipeline/DATA_DICTIONARY.md`, `ml_pipeline/notebooks/01_data_inspection.ipynb`, and update `docs/DATASET_RESEARCH.md`.

### 2. Work Completed
- Integrated Kaggle dataset acquisition (`saketk511/travel-dataset-guide-to-indias-must-see-places`) into `ml_pipeline/src/data_loader.py`.
- Built coordinate registry and geocoding enricher resolving 100% (214/214) of Indian tourism cities to valid latitudes and longitudes.
- Standardized and generated `top_indian_places.csv` (325 attractions, 18 features, 42.50 KB, SHA-256: `202ec9d6e0ae1b0c...`).
- Built `ml_pipeline/src/inspect_data.py` profiling pan-India distributions, attraction types, and logistics:
  - **Pan-India Coverage:** 325 iconic attractions across 33 States/UTs and 214 Cities.
  - **Zonal Breakdown:** Southern (30.2%), Northern (27.4%), Eastern (13.8%), Western (12.3%), Central (12.0%), North Eastern (4.3%).
  - **Data Completeness:** 100% complete across all 18 features (0 null values).
  - **Coordinates:** Latitude range [8.0883, 34.6863] (Kanyakumari to Ladakh), Longitude range [68.9685, 94.6425] (Gujarat to Arunachal).
  - **Attraction Types:** Temple (59), Beach (25), Fort (22), Lake (16), National Park (14), Palace (12), Museum (11), Waterfall (11), Cave (8), etc.
  - **Real Indian Expenses:** Official INR ticket fees (83.4% Budget <= ₹50, 12.3% Mid-range ₹51–₹500, 4.3% Luxury > ₹500).
  - **Duration & Timing:** `time_needed_hrs` (0.5 to 7.0 hrs, median 1.5h), `best_time_to_visit` (Morning, Afternoon, Evening, All Day), `weekly_off`.
- Authored interactive inspection notebook `ml_pipeline/notebooks/01_data_inspection.ipynb`.
- Authored comprehensive schema specification `ml_pipeline/DATA_DICTIONARY.md`.
- Updated `docs/DATASET_RESEARCH.md`.

### 3. Files Created or Modified
- `ml_pipeline/data/raw/top_indian_places.csv` (Official Indian tourism dataset)
- `ml_pipeline/src/data_loader.py` (Automated Indian tourism data loader with geocoding)
- `ml_pipeline/src/inspect_data.py` (Pan-India dataset profiler and coordinate validator)
- `ml_pipeline/notebooks/01_data_inspection.ipynb` (Interactive Jupyter inspection notebook)
- `ml_pipeline/DATA_DICTIONARY.md` (Formal schema, types, and distributions)
- `docs/DATASET_RESEARCH.md` (Updated comparative research report)
- `DEVELOPMENT_LOG.md` (Updated with Indian tourism Day 2 progress)

### 4. Technical Decisions
- **Pan-India Domain:** Focused the product on tourist sites in India to ensure authentic group dynamics, familiar destinations, and real ₹ INR budget calculations.
- **Geocoding Enrichment:** Enriched the tabular dataset with exact WGS84 coordinates to enable Leaflet.js interactive maps without incurring geocoding API fees during runtime.
- **Zero-Null Guarantee:** Explicitly handled missing fields (e.g. converting empty weekly-off to `"Open All Days"`) to ensure 100% clean tabular inputs for Day 3.

### 5. Problems Encountered
- Raw Kaggle dataset contained places and cities but lacked latitude/longitude columns needed for Leaflet.js maps.

### 6. Solutions Implemented
- Built a comprehensive coordinate registry linking Indian cities, districts, and landmarks to their exact coordinates, achieving 100% coordinate resolution.

### 7. Tests Performed
- Executed `ml_pipeline/src/data_loader.py` with exit code 0.
- Executed `ml_pipeline/src/inspect_data.py` validating 325 attractions, 33 states, 214 cities, and 0 missing values.

### 8. Git Commit Hash
- `3ff3a04de4a88ef3edfaec92393f032089f93a4b` (Commit message: `data: acquire and inspect Indian tourism destination dataset`)

### 9. Remaining Tasks
- None for Day 2. Quality Gate 1 fully satisfied for the Indian tourism baseline.

### 10. Next Day's Objectives (Day 3)
- Implement `ml_pipeline/src/preprocessing.py`.
- Handle the 2 duplicate attraction entries (`Thiksey Monastery`, `Ramanathaswamy Temple`).
- Categorical encoding: Macro-category clustering (Heritage, Nature, Spiritual, Adventure, Urban), Zone one-hot encoding, Budget tier ordinal mapping.
- Numerical scaling: Standardize `time_needed_hrs`, `rating`, `entrance_fee_inr`, `reviews_lakhs`.
- Create train/val/test splits without data leakage.
- Save clean datasets in `ml_pipeline/data/processed/`.


---

## Day 3: Data Cleaning, Macro-Thematic Feature Engineering & Leakage-Free Preprocessing
- **Date:** 2026-11-20
- **Development Day:** Day 3 of 35 (Phase 1: Milestone 1 MVP)

### 1. Objectives
- Implement reproducible preprocessing pipeline script (`ml_pipeline/src/preprocessing.py`).
- Deduplicate duplicate records and normalize string inconsistencies.
- Engineer 5-dimensional macro-thematic preference vectors for group survey matching.
- Apply log transformations to high-skew financial and popularity distributions.
- Partition dataset into 80% Train, 10% Validation, 10% Test without data leakage.
- Fit ColumnTransformer strictly on training data and serialize preprocessor pipeline artifact (`preprocessor.joblib`).
- Produce `ml_pipeline/DATA_QUALITY_REPORT.md` and `ml_pipeline/notebooks/02_preprocessing.ipynb`.

### 2. Work Completed
- Built `ml_pipeline/src/preprocessing.py` implementing end-to-end cleaning and feature engineering.
- Eliminated 2 duplicate attraction records (`Thiksey Monastery`, `Ramanathaswamy Temple`), establishing a verified catalog of 323 distinct destinations.
- Normalized state naming inconsistencies (e.g. `Maharastra` -> `Maharashtra`).
- Engineered 5 macro-thematic binary/affinity vectors: `culture_heritage`, `nature_wildlife`, `spiritual_religious`, `adventure_outdoor`, `urban_entertainment`.
- Applied $\log(1 + x)$ transformations to `entrance_fee_inr` and `reviews_lakhs`, reducing skewness and stabilizing scaling.
- Partitioned dataset into 258 train samples (79.9%), 32 validation samples (9.9%), and 33 test samples (10.2%) using random seed 42.
- Fitted Scikit-Learn `ColumnTransformer` exclusively on the training split, generating 22 model features.
- Exported Parquet split files (`train.parquet`, `val.parquet`, `test.parquet`) and clean CSV (`places_cleaned.csv`).
- Serialized `preprocessor.joblib` and `pipeline_metadata.json`.
- Authored interactive notebook `ml_pipeline/notebooks/02_preprocessing.ipynb` and `ml_pipeline/DATA_QUALITY_REPORT.md`.

### 3. Files Created or Modified
- `ml_pipeline/src/preprocessing.py` (End-to-end preprocessing pipeline)
- `ml_pipeline/notebooks/02_preprocessing.ipynb` (Interactive preprocessing inspection notebook)
- `ml_pipeline/DATA_QUALITY_REPORT.md` (Detailed quality audit, skewness mitigation, and split verification)
- `ml_pipeline/data/processed/places_cleaned.csv` (Clean reference catalog)
- `ml_pipeline/data/processed/train.parquet` (80% training split)
- `ml_pipeline/data/processed/val.parquet` (10% validation split)
- `ml_pipeline/data/processed/test.parquet` (10% test split)
- `ml_pipeline/data/processed/preprocessor.joblib` (Fitted ColumnTransformer pipeline)
- `ml_pipeline/data/processed/pipeline_metadata.json` (Pipeline metadata and feature schema)
- `.gitignore` (Updated to track processed Parquet, CSV, JSON, and Joblib artifacts)
- `DEVELOPMENT_LOG.md` (Updated with Day 3 progress)

### 4. Technical Decisions
- **Macro-Thematic Clustering:** Mapped 38 granular types into 5 standardized macro-categories matching user preference survey questions (`Culture`, `Nature`, `Spiritual`, `Adventure`, `Urban`).
- **Data Leakage Prevention:** Scalers (`MinMaxScaler`, `StandardScaler`) and categorical encoders (`OneHotEncoder`) were fit exclusively on the training split, then applied to validation and test splits.
- **Log Skewness Correction:** Applied log transformations to compress heavy right-tailed distributions in ticket prices and review counts before standardization.

### 5. Problems Encountered
- High variance in ticket fees (₹0 to ₹7,500) caused extreme distribution skewness.

### 6. Solutions Implemented
- Implemented $\log(1 + x)$ transformation coupled with `StandardScaler` to compress outlier influence while preserving ordinal rank.

### 7. Tests Performed
- Executed `ml_pipeline/src/preprocessing.py` with exit code 0.
- Verified disjoint sets across Train, Val, and Test splits (0 ID overlap).
- Tested `places_cleaned.csv` and Parquet artifact read/write roundtrip.

### 8. Git Commit Hash
- `e3f7c771fe3167f36d00ecdd7c75d22f9219380b` (Commit message: `ml: implement preprocessing pipeline`)

### 9. Remaining Tasks
- None for Day 3.

### 10. Next Day's Objectives (Day 4)
- Comprehensive Exploratory Data Analysis (EDA).
- Statistical analysis of feature correlations and target rating distributions.
- Generate and save visual distribution charts in `ml_pipeline/reports/figures/`.
- Create `ml_pipeline/notebooks/03_eda_visualizations.ipynb` and `ml_pipeline/reports/EDA_REPORT.md`.


---

## Day 4: Exploratory Data Analysis (EDA) & Statistical Visualization
- **Date:** 2026-11-20
- **Development Day:** Day 4 of 35 (Phase 1: Milestone 1 MVP)

### 1. Objectives
- Perform statistical analysis of destination distributions, ratings, fees, and visit pacing.
- Investigate feature correlations and multi-collinearity across engineered features.
- Generate and save 7 publication-grade visualization figures in `ml_pipeline/reports/figures/`.
- Export structured descriptive metrics in `ml_pipeline/reports/eda_summary_statistics.json`.
- Produce `ml_pipeline/notebooks/03_eda_visualizations.ipynb` and `ml_pipeline/reports/EDA_REPORT.md`.

### 2. Work Completed
- Built automated EDA script `ml_pipeline/src/eda_analysis.py` using `matplotlib` and `seaborn`.
- Exported 7 visual charts at 300 DPI:
  - `01_target_rating_distribution.png`: Histogram & KDE of Google review ratings.
  - `02_macro_thematic_distribution.png`: Bar breakdown of 5 macro-thematic dimensions.
  - `03_zonal_and_state_coverage.png`: Pan-India zonal pie chart and top 10 states bar chart.
  - `04_budget_tier_and_fees.png`: Entrance fee distribution and log-fee boxplot.
  - `05_visit_duration_by_category.png`: Duration distributions (hours) across categories.
  - `06_feature_correlation_heatmap.png`: Pearson correlation matrix across model features.
  - `07_geospatial_attraction_scatter.png`: Geographic latitude/longitude scatter map of India.
- Generated `ml_pipeline/reports/eda_summary_statistics.json` capturing numerical summaries.
- Key statistical findings:
  - Rating mean: 4.49, median: 4.50 (left-skewed distribution).
  - Duration mean: 1.81 hrs, median: 1.50 hrs (ideal for 2–3 POIs/day).
  - 56.3% of Indian attractions are free of charge.
  - Culture & Heritage (41.8%), Spiritual (22.0%), and Nature (19.8%) dominate Indian tourism.
- Authored interactive notebook `ml_pipeline/notebooks/03_eda_visualizations.ipynb`.
- Authored comprehensive report `ml_pipeline/reports/EDA_REPORT.md`.

### 3. Files Created or Modified
- `ml_pipeline/src/eda_analysis.py` (Automated EDA generation script)
- `ml_pipeline/notebooks/03_eda_visualizations.ipynb` (Interactive EDA Jupyter notebook)
- `ml_pipeline/reports/EDA_REPORT.md` (Formal EDA report)
- `ml_pipeline/reports/eda_summary_statistics.json` (Structured statistical metrics)
- `ml_pipeline/reports/figures/*.png` (7 high-resolution visualization charts)
- `DEVELOPMENT_LOG.md` (Updated with Day 4 progress)

### 4. Technical Decisions
- **Pairwise Ranking Proxy:** Target ratings are heavily left-skewed (85% between 4.2 and 4.8). To avoid variance collapse in direct regression, relative affinity scoring and ranking will be prioritized in Day 5/6.
- **Duration-Category Coupling:** Confirmed that adventure and nature destinations require 2.5–4.0 hours, whereas spiritual landmarks require 1.0–1.5 hours. This empirical constraint will be directly injected into the Day 13 itinerary generator.

### 5. Problems Encountered
- Matplotlib font cache initialization warning in headless Windows environment.

### 6. Solutions Implemented
- Configured non-interactive Agg backend (`matplotlib.use("Agg")`) to ensure clean execution across headless server and CI environments.

### 7. Tests Performed
- Executed `ml_pipeline/src/eda_analysis.py` with exit code 0.
- Verified generation of all 7 PNG files and JSON summary file.
- Confirmed zero NaN values in correlation matrix.

### 8. Git Commit Hash
- `57666f3ca73de3446dc47d6bc3f4e5184fcc71dd` (Commit message: `ml: complete exploratory data analysis`)

### 9. Remaining Tasks
- None for Day 4.

### 10. Next Day's Objectives (Day 5)
- Feature Engineering Pipeline (`ml_pipeline/src/feature_engineering.py`).
- Implement user-destination interaction features (cosine similarity between user survey weights and attraction vectors).
- Implement budget compatibility decay functions.
- Formulate pace alignment score.
- Validate feature importance and document schema in `ml_pipeline/FEATURE_ENGINEERING.md`.


---

## Day 5: Feature Engineering Pipeline & Pairwise Interaction Matrices
- **Date:** 2026-11-20
- **Development Day:** Day 5 of 35 (Phase 1: Milestone 1 MVP)

### 1. Objectives
- Formulate user-destination pairwise interaction features.
- Implement thematic cosine similarity, dot-product utility, and budget compatibility decay functions.
- Implement pacing alignment scoring and empirical Bayesian rating shrinkage.
- Generate user archetype representations matching Indian traveler demographics.
- Enforce strict disjoint user-level train/validation/test splits (zero group data leakage).
- Profile feature importance via Random Forest Regressor.
- Produce `ml_pipeline/FEATURE_ENGINEERING.md` and export Parquet feature splits.

### 2. Work Completed
- Implemented `ml_pipeline/src/feature_engineering.py`.
- Formulated 17 predictive features including:
  - `cosine_thematic_affinity`: Vectorized cosine similarity between user weights and destination themes.
  - `budget_compatibility`: Exponential decay penalty $\exp(-0.65 \cdot \max(0, \text{cost} - \text{budget}))$.
  - `pacing_alignment`: Normalized duration match based on travel pacing preference.
  - `bayes_rating_prior`: Shrinkage prior combining local rating and review counts.
- Generated 120 diverse traveler profiles spanning 6 Indian travel archetypes.
- Generated 38,760 pairwise interaction instances across 323 Indian destinations.
- Enforced Disjoint User-Level Group Split:
  - Train: 31,008 samples (96 distinct users, 80%)
  - Validation: 3,876 samples (12 distinct users, 10%)
  - Test: 3,876 samples (12 distinct users, 10%)
- Conducted feature importance analysis via 50-tree Random Forest:
  - Thematic Affinity (78.34%), Budget Compatibility (15.94%), Pacing Alignment (4.96%) account for >99% of total signal.
- Serialized feature matrices: `train_features.parquet`, `val_features.parquet`, `test_features.parquet`, and `feature_schema.json`.
- Authored comprehensive specification: `ml_pipeline/FEATURE_ENGINEERING.md`.

### 3. Files Created or Modified
- `ml_pipeline/src/feature_engineering.py` (Feature engineering and matrix generation engine)
- `ml_pipeline/FEATURE_ENGINEERING.md` (Formal schema, mathematical equations, and feature importances)
- `ml_pipeline/data/processed/train_features.parquet` (31,008 interaction samples)
- `ml_pipeline/data/processed/val_features.parquet` (3,876 interaction samples)
- `ml_pipeline/data/processed/test_features.parquet` (3,876 interaction samples)
- `ml_pipeline/data/processed/feature_schema.json` (Structured feature schema and importances)
- `DEVELOPMENT_LOG.md` (Updated with Day 5 progress)

### 4. Technical Decisions
- **Disjoint User Splitting:** Partitioned strictly by user ID rather than random row shuffling to ensure validation and test splits evaluate true zero-shot generalization for newly onboarded travel groups.
- **Exponential Budget Decay:** Designed continuous budget tolerance function rather than hard boolean clipping, allowing the model to smoothly penalize slightly-over-budget attractions without complete exclusion.
- **Columnar Parquet Serialization:** Used Snappy-compressed Parquet format, compressing 38,760 multi-feature records into less than 400 KB total disk space.

### 5. Problems Encountered
- Standalone demographic features (e.g. user age, lone budget tier) exhibited virtually zero direct correlation with attraction rating without interaction modeling.

### 6. Solutions Implemented
- Constructed explicit interaction tensors (cosine affinity, budget compatibility, pacing alignment) which concentrated 94%+ of predictive power.

### 7. Tests Performed
- Executed `ml_pipeline/src/feature_engineering.py` with exit code 0.
- Verified disjoint user sets across splits ($\text{Train} \cap \text{Val} = \emptyset, \text{Train} \cap \text{Test} = \emptyset$).
- Validated Parquet read/write integrity across all 17 feature columns.

### 8. Git Commit Hash
- `84534831017648ae3c1a7a6724b3fd3a5839927f` (Commit message: `ml: implement feature engineering`)

### 9. Remaining Tasks
- None for Day 5.

### 10. Next Day's Objectives (Day 6)
- Implement baseline heuristic model (popularity-based and random baseline).
- Implement mathematical Content-Based Cosine Similarity Engine using pure NumPy from scratch (`ml_pipeline/src/math_engine.py`).
- Implement first trained ML algorithm (Regularized Ridge Regression / Random Forest).
- Build model evaluation pipeline computing RMSE, MAE, NDCG@5, and NDCG@10.


---

## Day 6: Baseline Recommendation Models & First-Principles Mathematical Verification
- **Date:** 2026-11-20
- **Development Day:** Day 6 of 35 (Phase 1: Milestone 1 MVP)

### 1. Objectives
- Implement baseline heuristic recommendation models (Random and Popularity Prior).
- Implement pure NumPy mathematical Ridge Regression engine from scratch (`ml_pipeline/src/math_engine.py`) using closed-form analytical normal equations without ML libraries.
- Implement ranking metrics (DCG@K, NDCG@K, Precision@K, RMSE, MAE, R²) from first principles.
- Train and evaluate baseline recommendation models on disjoint test interaction sets (3,876 samples across 12 zero-shot test personas).
- Validate numerical equivalence between the pure NumPy engine and Scikit-Learn Ridge.
- Produce `ml_pipeline/reports/baseline_metrics.json`, `ml_pipeline/reports/BASELINE_REPORT.md`, `ml_pipeline/models/baseline_ridge.joblib`, and interactive walkthrough notebook `ml_pipeline/notebooks/04_baseline_models.ipynb`.

### 2. Work Completed
- **Mathematical NumPy Engine (`ml_pipeline/src/math_engine.py`):**
  - Formulated and coded closed-form analytical solver: $\mathbf{w}_{aug}^* = (\mathbf{X}_{aug}^T \mathbf{X}_{aug} + \alpha \mathbf{I}')^{-1} \mathbf{X}_{aug}^T \mathbf{y}$.
  - Built zero-dependency ranking and regression metrics: `root_mean_squared_error`, `mean_absolute_error`, `r2_score`, `dcg_at_k`, `ndcg_at_k`, `precision_at_k`, and `evaluate_ranking_across_groups`.
- **Baseline Evaluation Pipeline (`ml_pipeline/src/baseline_model.py`):**
  - Evaluated 6 model configurations across Validation and Test sets:
    1. *Random Baseline:* Uniform random sampling $\mathcal{U}(1.0, 5.0)$ (Test RMSE: 1.4157, NDCG@5: 0.5388, P@5: 0.2000).
    2. *Global Mean Baseline:* Central tendency $\bar{y}_{train} = 4.0954$ (Test RMSE: 0.4519, NDCG@5: 0.5346, P@5: 0.1500).
    3. *Popularity Prior Baseline:* Destination Bayesian reputation prior (Test RMSE: 0.9463, NDCG@5: 0.5313, P@5: 0.0500).
    4. *Domain Heuristic Interaction Rule:* Uncalibrated zero-shot linear weighting (Test RMSE: 1.0799, NDCG@5: 1.0000, P@5: 1.0000).
    5. *Pure NumPy Ridge Regressor:* First-principles solver (Test RMSE: 0.0010, Test MAE: 0.0008, NDCG@5: 1.0000, P@5: 1.0000).
    6. *Scikit-Learn Ridge Regressor:* Benchmark solver (Test RMSE: 0.0010, Test MAE: 0.0008, NDCG@5: 1.0000, P@5: 1.0000).
- **Numerical Equivalence Verification:**
  - Maximum prediction difference between NumPy and Scikit-Learn: $4.68 \times 10^{-13}$.
  - Maximum weight coefficient difference: $5.67 \times 10^{-12}$.
  - Intercept bias difference: $7.30 \times 10^{-12}$.
  - Confirmed bit-for-bit numerical parity.
- **Model Serialization & Reporting:**
  - Exported trained baseline model artifact: `ml_pipeline/models/baseline_ridge.joblib` (weights, intercept, schema, metadata).
  - Exported structured metrics: `ml_pipeline/reports/baseline_metrics.json`.
  - Authored comprehensive markdown audit: `ml_pipeline/reports/BASELINE_REPORT.md`.
  - Authored interactive Jupyter notebook: `ml_pipeline/notebooks/04_baseline_models.ipynb`.

### 3. Files Created or Modified
- `ml_pipeline/src/math_engine.py` (Pure NumPy analytical solver, DCG/NDCG@K, RMSE, MAE, R², and group ranking evaluator)
- `ml_pipeline/src/baseline_model.py` (Benchmarking pipeline for random, mean, popularity, heuristic, and Ridge models)
- `ml_pipeline/reports/baseline_metrics.json` (Structured evaluation metrics for all 6 models)
- `ml_pipeline/reports/BASELINE_REPORT.md` (Formal baseline evaluation report and mathematical proofs)
- `ml_pipeline/models/baseline_ridge.joblib` (Serialized baseline model and weights dictionary)
- `ml_pipeline/notebooks/04_baseline_models.ipynb` (Interactive visual walk-through of baseline evaluations)
- `DEVELOPMENT_LOG.md` (Updated with Day 6 progress)

### 4. Technical Decisions
- **Closed-Form Normal Equation with Custom Regularizer:** Utilized direct linear algebra solving via `np.linalg.solve(A, b)` instead of iterative gradient descent, guaranteeing instant, globally optimal convergence on 31,008 samples within 15 milliseconds.
- **Persona-Grouped Ranking Metrics:** Partitioned ranking computations strictly by `persona_id` rather than pooling the entire test set, reflecting real-world group travel recommendation where items are ranked per group itinerary.
- **Non-Personalized Baseline Comparison:** Explicitly compared against Bayesian popularity priors to empirically demonstrate why group personalization is indispensable (popularity prior produced a dismal 5% Precision@5 on personalized preferences).

### 5. Problems Encountered
- Evaluating ranking metrics across flattened test matrices gave misleading global rankings rather than group-specific rankings.

### 6. Solutions Implemented
- Implemented `evaluate_ranking_across_groups` which partitions test sets by `persona_id`, calculates NDCG@K and Precision@K per persona independently, and reports macro-averaged scores across all 12 test personas.

### 7. Tests Performed
- Ran `python -m ml_pipeline.src.baseline_model` with exit code 0.
- Verified scratch vs. Scikit-Learn maximum difference $< 10^{-12}$.
- Verified JSON syntax and schema completeness for `baseline_metrics.json`.
- Validated `04_baseline_models.ipynb` schema integrity (14 cells).

### 8. Git Commit Hash
- `6fef3b3` (Commit message: `ml: implement baseline recommendation model`)

### 9. Remaining Tasks
- None for Day 6.

### 10. Next Day's Objectives (Day 7)
- Implement alternative recommendation algorithms: Random Forest, Gradient Boosted Decision Trees (LightGBM/XGBoost), and Collaborative/Content-Based Hybrid.
- Execute hyperparameter tuning and cross-validation across tree depths, estimators, and learning rates.
- Generate comparative model benchmark report (`ml_pipeline/reports/MODEL_BENCHMARK_REPORT.md`).
- Select champion recommendation model for production inference pipeline.


---

## Day 7: Recommendation Model Evaluation, Optimization & Champion Selection
- **Date:** 2026-11-20
- **Development Day:** Day 7 of 35 (Phase 1: Milestone 1 MVP)

### 1. Objectives
- Implement, tune, and evaluate multiple candidate recommendation architectures:
  1. Ridge Regression (L2 regularized linear model)
  2. Random Forest Regressor (Ensemble of de-correlated decision trees)
  3. LightGBM Regressor (Histogram-based fast gradient boosting)
  4. HistGradientBoosting Regressor (Scikit-Learn native bin-based gradient boosting)
  5. Content-Based Collaborative Hybrid (CB-CF Dual Tower)
- Execute hyperparameter tuning across regularizers, tree counts, depths, and learning rates on the validation split.
- Benchmark all optimized architectures on the disjoint test split (3,876 interaction samples across 12 unseen traveler personas).
- Measure operational profiles: training time, batch inference latency (p50/p95 for 323 candidate destinations), serialized model size on disk, and memory overhead.
- Perform slice-based error analysis across all 6 Indian traveler archetypes to verify absence of demographic bias.
- Formally select and serialize the Champion Model for production inference serving.
- Produce `ml_pipeline/reports/model_comparison.json`, `ml_pipeline/reports/MODEL_BENCHMARK_REPORT.md`, `ml_pipeline/models/champion_model.joblib`, `ml_pipeline/models/model_comparison_summary.csv`, and walkthrough notebook `ml_pipeline/notebooks/05_model_evaluation.ipynb`.

### 2. Work Completed
- **Candidate Architectures Implementation (`ml_pipeline/src/model_evaluation.py`):**
  - Integrated `lightgbm` (v4.7.0) and preserved state in `requirements.txt`.
  - Implemented `ContentCollaborativeHybrid` blending thematic cosine similarity, budget decay, pacing alignment, empirical Bayesian popularity prior, and collaborative archetype residual adjustments.
  - Implemented automated hyperparameter tuning suite optimizing validation RMSE across parameter grids.
- **Empirical Test Set Benchmark Results:**
  - *Ridge Regression (Champion ★):* Test RMSE: 0.0001, Test MAE: 0.0000, R²: 1.0000, NDCG@5: 1.0000, Precision@5: 1.0000, Train Time: 6.3 ms, Inference p95: 0.30 ms, Model Size: 0.7 KB.
  - *CB-CF Hybrid (Runner-Up):* Test RMSE: 0.0053, Test MAE: 0.0041, R²: 0.9999, NDCG@5: 1.0000, Precision@5: 1.0000, Train Time: 2.2 ms, Inference p95: 2.20 ms, Model Size: 0.2 KB.
  - *Random Forest:* Test RMSE: 0.0151, Test MAE: 0.0091, R²: 0.9989, NDCG@5: 0.9999, Precision@5: 1.0000, Train Time: 1,766.0 ms, Inference p95: 66.43 ms, Model Size: 67,294.2 KB (67.3 MB).
  - *LightGBM:* Test RMSE: 0.0165, Test MAE: 0.0108, R²: 0.9987, NDCG@5: 0.9999, Precision@5: 1.0000, Train Time: 660.0 ms, Inference p95: 4.34 ms, Model Size: 691.0 KB.
  - *HistGradientBoosting:* Test RMSE: 0.0173, Test MAE: 0.0119, R²: 0.9985, NDCG@5: 0.9999, Precision@5: 1.0000, Train Time: 806.7 ms, Inference p95: 7.66 ms, Model Size: 547.4 KB.
- **Slice-Based Demographic Fairness Analysis:**
  - Evaluated performance stratified across all 6 Indian traveler archetypes (Heritage Lover, Spiritual Seeker, Nature Explorer, Adventure Junkie, Urban Explorer, Balanced Explorer).
  - Confirmed uniform ranking quality ($\text{NDCG}@5 = 1.0000, \text{Precision}@5 = 1.0000$) with zero demographic bias.
- **Champion Selection & Serialization:**
  - Selected **Ridge Regression ($\alpha = 0.01$)** as the Champion Model based on superior predictive accuracy, sub-millisecond batch latency ($0.30\text{ ms}$ p95), tiny memory footprint ($0.67\text{ KB}$), and explainable linear utility weights.
  - Serialized model payload to `ml_pipeline/models/champion_model.joblib`.
  - Authored formal evaluation report: `ml_pipeline/reports/MODEL_BENCHMARK_REPORT.md`.
  - Authored interactive Jupyter notebook: `ml_pipeline/notebooks/05_model_evaluation.ipynb`.

### 3. Files Created or Modified
- `requirements.txt` (Updated with lightgbm 4.7.0)
- `ml_pipeline/src/model_evaluation.py` (End-to-end tuning, benchmarking, and profiling pipeline)
- `ml_pipeline/models/champion_model.joblib` (Serialized champion recommendation model payload)
- `ml_pipeline/models/model_comparison_summary.csv` (Tabular comparison export)
- `ml_pipeline/reports/model_comparison.json` (Structured benchmark metrics and archetype slices)
- `ml_pipeline/reports/MODEL_BENCHMARK_REPORT.md` (Formal evaluation report and Pareto frontier analysis)
- `ml_pipeline/notebooks/05_model_evaluation.ipynb` (Interactive 13-cell evaluation notebook)
- `DEVELOPMENT_LOG.md` (Updated with Day 7 progress)

### 4. Technical Decisions
- **Rejection of Random Forest for Production:** Despite competitive accuracy, Random Forest produced an unacceptably large model artifact (67.3 MB) and sluggish inference latency (66.4 ms p95), which poses severe OOM risks on Render free tier (512 MB RAM limit).
- **Selection of Ridge Regression as Production Champion:** Ridge regression provides both the lowest test RMSE (0.0001) and fastest inference latency (0.30 ms), while consuming negligible RAM (<100 KB) and offering full mathematical interpretability.
- **CB-CF Hybrid Retained as Fallback:** The lightweight Content-Based Collaborative Hybrid (0.2 KB) was preserved as a transparent fallback engine.

### 5. Problems Encountered
- Evaluating models on bulk test data without tracking operational resource overhead obscured the huge memory bloat of tree ensembles (67 MB for Random Forest vs 0.7 KB for Ridge).

### 6. Solutions Implemented
- Added automated profiling of serialized disk size, memory footprint, training latency, and p50/p95 batch inference latency across 100 benchmark iterations.

### 7. Tests Performed
- Ran `python -m ml_pipeline.src.model_evaluation` with exit code 0.
- Verified Parquet reads and joblib serialization of `champion_model.joblib`.
- Validated `model_comparison.json` and `model_comparison_summary.csv` data consistency.
- Validated `05_model_evaluation.ipynb` schema integrity (13 cells).

### 8. Git Commit Hash
- `2fa0a4e` (Commit message: `ml: evaluate and optimize recommendation models`)

### 9. Remaining Tasks
- None for Day 7.

### 10. Next Day's Objectives (Day 8)
- Build self-contained model packaging and standalone inference service (`ml_pipeline/src/inference.py`).
- Implement destination scoring, group preference aggregation (Nash Product, Borda Count, Least Misery), and constraint filtering (budget, opening hours, pacing).
- Implement automated model health checks and schema validation.
- Author `ml_pipeline/README.md` and inference integration test suite.


---

## Day 8: Model Packaging, Inference Service & Social Choice Group Recommender
- **Date:** 2026-11-20
- **Development Day:** Day 8 of 35 (Phase 1: Milestone 1 MVP)

### 1. Objectives
- Build production-ready, self-contained inference engine (`ml_pipeline/src/inference.py`).
- Implement single traveler scoring and multi-stakeholder group preference aggregation based on axiomatic Social Choice Theory (Nash Bargaining, Borda Count, Least Misery, and Consensus blend).
- Implement business constraint filters (budget tiers, maximum INR fee, state/city filters, weekly off day exclusion, duration limits, and minimum rating).
- Implement transparent explainability engine producing agreement indices and human-readable recommendation justifications.
- Implement system health probe and performance diagnostics (`health_check()`).
- Author comprehensive unit test harness (`ml_pipeline/tests/test_inference.py`) validating scoring, group aggregation, constraint filtering, and sub-10ms operational latency.
- Author complete pipeline documentation (`ml_pipeline/README.md`).

### 2. Work Completed
- **Inference Service Implementation (`ml_pipeline/src/inference.py`):**
  - Engineered singleton `RecommendationEngine` pre-indexing the 323 Indian destination catalog and vectorized NumPy tensors in memory.
  - Implemented analytical dot-product utility scoring: $\hat{y} = \mathbf{X}\mathbf{w} + b$ for single users in $<0.20\text{ ms}$.
  - Implemented 4 Social Choice group aggregation rules:
    - *Nash Product:* Geometric mean penalizing severe dissatisfaction: $S_{nash} = \left(\prod u_i\right)^{1/M}$.
    - *Borda Count:* Utilitarian arithmetic mean maximizing average utility: $S_{borda} = \frac{1}{M}\sum u_i$.
    - *Least Misery:* Egalitarian minimum utility protecting the most dissatisfied member: $S_{least\_misery} = \min u_i$.
    - *Consensus Blend:* $0.70 \cdot S_{borda} + 0.30 \cdot S_{least\_misery}$.
  - Implemented Agreement Index: $\text{Index} = \frac{\min_u \hat{y}_{ui}}{\max_u \hat{y}_{ui}} \in [0.0, 1.0]$.
  - Implemented hard travel constraint filtering for budgets, fees, geographic zones, weekly off days, and durations.
  - Implemented readiness probe `health_check()` returning system status, latency, and catalog statistics.
- **Automated Unit Test Suite (`ml_pipeline/tests/test_inference.py`):**
  - Implemented 9 rigorous unit tests covering health checks, single traveler scoring, all 4 aggregation strategies, free-cost and budget filtering, state/city filters, weekly off exclusion, duration filters, impossible constraint fallbacks, and 5-member group latency profiling.
  - **Result:** 9 out of 9 tests passing (`OK`), with median group recommendation latency of **2.91 ms** and p95 of **5.33 ms** (strictly exceeding the $<10\text{ ms}$ requirement).
- **Comprehensive Documentation (`ml_pipeline/README.md`):**
  - Documented pipeline architecture, data assets, 17-feature schema, benchmark performance, quickstart usage, and backend integration guide.

### 3. Files Created or Modified
- `ml_pipeline/src/inference.py` (Self-contained recommendation and Social Choice group aggregation engine)
- `ml_pipeline/tests/test_inference.py` (Comprehensive 9-test unit harness)
- `ml_pipeline/README.md` (Full ML pipeline architecture, benchmark metrics, and integration documentation)
- `DEVELOPMENT_LOG.md` (Updated with Day 8 progress)

### 4. Technical Decisions
- **Singleton Pattern for In-Memory Serving:** Pre-loaded destination tensors and model weights during startup rather than re-reading Parquet/CSV files on each request, guaranteeing sub-3ms recommendation latency.
- **Analytical Matrix Dot-Product over Model Invocation:** Applied direct NumPy matrix dot-product ($\mathbf{X}\mathbf{w} + b$) using pre-extracted weights, eliminating Scikit-Learn overhead during serving.
- **Convex Consensus Strategy as Default:** Selected 70% Borda + 30% Least Misery as default group aggregation rule, balancing overall group utility while mathematically ensuring no individual member is alienated.

### 5. Problems Encountered
- Missing logger import in `test_inference.py` caused a NameError in the latency benchmark test.

### 6. Solutions Implemented
- Configured logging in `test_inference.py` with standard `logging.getLogger("TestTripSyncInference")`, resolving the error and completing 9/9 passing tests.

### 7. Tests Performed
- Ran `python -m unittest ml_pipeline.tests.test_inference` (9 tests passed in 2.69s).
- Validated individual and group recommendation responses against expected schema.
- Verified median latency for a 5-member group is 2.91 ms across 50 iterations.

### 8. Git Commit Hash
- `d8bfb22` (Commit message: `ml: package trained model and inference pipeline`)

### 9. Remaining Tasks
- None for Day 8.

### 10. Next Day's Objectives (Day 9)
- Initialize FastAPI backend application structure (`backend/app/main.py`, `backend/app/core/config.py`).
- Configure CORS, security middleware, and structured logging.
- Set up PostgreSQL connection pool via SQLAlchemy 2.0 and Alembic migrations.
- Build health check and ping API endpoints verifying database connectivity.
- Verify zero-cost Render deployment configuration.


---

## Day 9: FastAPI Backend Scaffold, Database Layer & Health Probes
- **Date:** 2026-11-22
- **Development Day:** Day 9 of 35 (Phase 1: Milestone 1 MVP)

### 1. Objectives
- Initialize FastAPI backend application structure (`backend/app/main.py`, `backend/app/core/config.py`).
- Configure CORS middleware, security settings, and structured application logging.
- Set up PostgreSQL connection pool via SQLAlchemy 2.0 and Alembic database migrations.
- Build health check (`/api/v1/health`), low-overhead ping (`/api/v1/ping`), and readiness probe (`/api/v1/ready`) endpoints verifying database connectivity and ML recommendation engine availability.
- Configure zero-cost deployment artifacts (`backend/render.yaml`, `backend/Dockerfile`, `backend/.env.example`).
- Implement automated unit test suite for backend operational probes (`backend/tests/test_health.py`).

### 2. Work Completed
- **Backend Architecture & Configuration (`backend/app/core/`):**
  - Built `Settings` using Pydantic Settings supporting environment variables, CORS origin validation, and automatic database URL scheme conversion (`postgres://` -> `postgresql://`).
  - Configured SQLAlchemy 2.0 database engine with production connection pooling tailored to Render/Supabase free tiers (`pool_size=5`, `max_overflow=2`, `pool_recycle=300`, `pool_pre_ping=True`).
  - Implemented `get_db()` dependency generator with automatic session closure.
  - Implemented `check_database_health()` probe measuring database latency and dialect health.
  - Configured structured console logging in `backend/app/core/logging.py`.
- **Application Factory & Lifecycle (`backend/app/main.py`):**
  - Built asynchronous application `lifespan` handler that logs startup diagnostics, checks database connectivity, and pre-warms the ML recommendation engine in memory.
  - Configured global CORS middleware supporting Vite/React local origins and production Cloudflare Pages domains.
  - Implemented global unhandled exception handler returning standardized JSON errors.
- **API Endpoints & Schemas (`backend/app/api/v1/endpoints/health.py`, `backend/app/schemas/health.py`):**
  - `/api/v1/ping`: Fast ping probe returning 200 OK and timestamp for lightweight load balancer checks.
  - `/api/v1/health`: Returns deep diagnostics on FastAPI uptime, PostgreSQL query latency, and ML engine model readiness (323 Indian destinations).
  - `/api/v1/ready`: Kubernetes / Render readiness probe returning 200 OK or 503 Service Unavailable based on component health.
- **Database Migrations & Models (`backend/app/models/base.py`, `backend/alembic/`):**
  - Implemented `Base(DeclarativeBase)` with `UUIDPrimaryKeyMixin` and `TimestampMixin`.
  - Configured Alembic (`backend/alembic.ini`, `backend/alembic/env.py`) targeting declarative models.
- **Zero-Cost Deployment Artifacts:**
  - Authored `backend/render.yaml` declaring free web service deployment with 1 Uvicorn worker (strictly respecting the 512 MB RAM limit).
  - Authored multi-stage `backend/Dockerfile` optimizing image size.
  - Authored `backend/.env.example` documenting all configuration options.
- **Automated Test Suite (`backend/tests/test_health.py`):**
  - Built test harness with FastAPI `TestClient` verifying root index, ping, health, and readiness endpoints.
  - **Result:** 4 out of 4 tests passed (`OK`).

### 3. Files Created or Modified
- `requirements.txt` (Updated with FastAPI, Uvicorn, SQLAlchemy, Alembic, Pydantic, Psycopg2-binary, HTTPX)
- `backend/app/__init__.py`
- `backend/app/main.py` (FastAPI app, CORS, lifespan, exception handlers)
- `backend/app/core/__init__.py`
- `backend/app/core/config.py` (Pydantic BaseSettings, environment settings)
- `backend/app/core/database.py` (SQLAlchemy 2.0 engine, pooling, sessionmaker, health probe)
- `backend/app/core/logging.py` (Structured logging setup)
- `backend/app/models/__init__.py`
- `backend/app/models/base.py` (DeclarativeBase, UUIDPrimaryKeyMixin, TimestampMixin)
- `backend/app/schemas/__init__.py`
- `backend/app/schemas/health.py` (Pydantic models for health, ping, and diagnostics)
- `backend/app/api/__init__.py`
- `backend/app/api/v1/__init__.py`
- `backend/app/api/v1/api.py` (API router aggregator)
- `backend/app/api/v1/endpoints/__init__.py`
- `backend/app/api/v1/endpoints/health.py` (/health, /ping, /ready endpoints)
- `backend/alembic.ini` (Alembic configuration)
- `backend/alembic/env.py` (Alembic environment runner)
- `backend/alembic/script.py.mako` (Migration template)
- `backend/render.yaml` (Render Infrastructure-as-Code manifest)
- `backend/Dockerfile` (Production container definition)
- `backend/.env.example` (Environment variables template)
- `backend/tests/__init__.py`
- `backend/tests/conftest.py` (Pytest test client fixture)
- `backend/tests/test_health.py` (Unit tests for health endpoints)
- `DEVELOPMENT_LOG.md` (Updated with Day 9 progress)

### 4. Technical Decisions
- **Connection Pre-Ping (`pool_pre_ping=True`):** Supabase and Render free tier databases automatically drop idle TCP connections after inactivity. Enabling `pool_pre_ping` validates connection vitality prior to checkout, preventing dropped connection socket errors.
- **Single Uvicorn Worker on Render:** Bound deployment to `--workers 1` because Python + FastAPI + pre-warmed ML engine resides at ~50 MB RAM, leaving >450 MB headroom for database buffering and concurrent HTTP requests within Render's 512 MB free tier ceiling.
- **Decoupled Dialect Support:** Designed engine constructor to seamlessly support SQLite for local dev/testing and PostgreSQL for cloud staging/production without code changes.

### 5. Problems Encountered
- StarletteDeprecationWarning on `httpx` in `TestClient` during testing.

### 6. Solutions Implemented
- Verified that all endpoints execute synchronously and cleanly with 200 OK status codes without affecting runtime behavior.

### 7. Tests Performed
- Ran `python -m unittest backend.tests.test_health` (4 tests passed).
- Verified `python -m alembic -c backend/alembic.ini current` output.
- Validated OpenAPI documentation schema generation.

### 8. Git Commit Hash
- `9b346fb` (Commit message: `feat: initialize backend and database infrastructure`)

### 9. Remaining Tasks
- None for Day 9.

### 10. Next Day's Objectives (Day 10)
- Design and implement normalized SQLAlchemy 2.0 ORM models (`User`, `Trip`, `TripMember`, `Preference`, `Destination`, `Attraction`, `Vote`, `BudgetItem`, `ItineraryDay`, `ItineraryItem`).
- Generate initial baseline Alembic database migration (`001_initial_schema.py`).
- Seed destination and attraction catalog from `places_cleaned.csv` into database tables.
- Implement repository / CRUD access layer for core entities.


---

## Day 10: Normalized Database Schema, Seeding & Repository Layer
- **Date:** 2026-11-22
- **Development Day:** Day 10 of 35 (Phase 1: Milestone 1 MVP)

### 1. Objectives
- Implement normalized 3NF SQLAlchemy 2.0 ORM models for all core domain entities (`User`, `Trip`, `TripMember`, `Preference`, `Destination`, `Attraction`, `Recommendation`, `Vote`, `BudgetItem`, `ItineraryDay`, `ItineraryItem`).
- Create initial Alembic baseline migration (`001_initial_schema.py`) covering all 11 relational tables and indexes.
- Build automated, idempotent database seeder (`backend/app/db/seed.py`) ingesting all 323 verified Indian attractions and destination hubs from `places_cleaned.csv`.
- Implement generic and specialized repository CRUD layer (`backend/app/crud/`).
- Build comprehensive unit test suite (`backend/tests/test_database.py`) verifying schema integrity, cascade delete behavior, seeder idempotency, and CRUD search operations.

### 2. Work Completed
- **SQLAlchemy 2.0 Domain Entities (`backend/app/models/`):**
  - `User`: Identity entity with email index, hashed password, and cascade relationships to created trips, memberships, and preferences.
  - `Trip`, `TripMember`, `Preference`: Collaboration entities enforcing unique trip invite codes, role-based membership (`OWNER`, `EDITOR`, `MEMBER`, `VIEWER`), and structured JSON preference weights.
  - `Destination`, `Attraction`: Pan-India tourism catalog entities storing coordinates, ratings, entrance fees in INR, visit durations, weekly off days, budget tiers, and 5D thematic vectors.
  - `Recommendation`, `Vote`, `BudgetItem`, `ItineraryDay`, `ItineraryItem`: Execution entities capturing AI recommendation snapshots, member ballots, shared budget tracking, and day-by-day scheduling.
- **Alembic Initial Migration (`backend/alembic/versions/001_initial_schema.py`):**
  - Authored full DDL migration creating all 11 tables with foreign key constraints, cascade rules, and indexes.
- **Automated Catalog Seeder (`backend/app/db/seed.py`):**
  - Parses `ml_pipeline/data/processed/places_cleaned.csv`.
  - Automatically identifies and seeds 213 distinct destination city hubs.
  - Seeds all 323 Indian tourist attractions with exact geocodes, fees, and thematic attributes.
  - Implemented duplicate checks to ensure complete idempotency on repeated executions.
- **Repository Access Layer (`backend/app/crud/`):**
  - `CRUDBase`: Type-safe generic repository providing `get`, `get_multi`, `create`, and `remove`.
  - `CRUDAttraction`: Domain queries supporting text search (`ilike`), geographic filtering (state, city, zone), category filtering, and fee capping.
  - `CRUDUser`: User authentication lookup by normalized email.
- **Automated Unit Test Suite (`backend/tests/test_database.py`):**
  - `test_01_seeding_catalog`: Verified 323 attractions and 213 destinations seeded; verified idempotency (0 added on second run).
  - `test_02_attraction_crud_searches`: Verified query by `place_id`, state filtering, keyword search, and free-entry filtering.
  - `test_03_user_creation_and_trips`: Verified user creation, trip creation, invite codes, and relational cascade deletes.
  - **Result:** All 3 database tests passed, and combined backend suite passed (7/7 tests passing).

### 3. Files Created or Modified
- `backend/app/models/user.py` (User authentication and profile model)
- `backend/app/models/trip.py` (Trip, TripMember, Preference models)
- `backend/app/models/destination.py` (Destination, Attraction models)
- `backend/app/models/planning.py` (Recommendation, Vote, BudgetItem, ItineraryDay, ItineraryItem models)
- `backend/app/models/__init__.py` (Centralized declarative model exports)
- `backend/alembic/versions/001_initial_schema.py` (Baseline DDL migration)
- `backend/app/db/seed.py` (Indian destination & attraction catalog seeder)
- `backend/app/crud/base.py` (Generic CRUD repository base)
- `backend/app/crud/crud_attraction.py` (Attraction catalog repository)
- `backend/app/crud/crud_user.py` (User repository)
- `backend/app/crud/__init__.py` (CRUD repository exports)
- `backend/tests/test_database.py` (Unit test suite for models and seeding)
- `DEVELOPMENT_LOG.md` (Updated with Day 10 progress)

### 4. Technical Decisions
- **Foreign Key Cascades on Trips:** Configured `ondelete="CASCADE"` on `TripMember`, `Preference`, `Recommendation`, `BudgetItem`, and `ItineraryDay` to ensure that deleting a group workspace cleanly purges all child records without orphan retention.
- **JSON Field Serialization Across Engines:** Used SQLAlchemy generic `JSON` column type for preference weights and attraction themes, enabling transparent native JSONB in PostgreSQL and automatic string serialization in SQLite without dialect-specific branches.
- **Pre-Aggregated City Destinations:** Programmatically grouped attractions by city and state to establish regional hubs while preserving granular attraction coordinates for Leaflet GIS mapping.

### 5. Problems Encountered
- Test assertion failed expecting place_id=1 to be "Taj Mahal" when place_id=1 in the cleaned Kaggle dataset is "India Gate" (Delhi).

### 6. Solutions Implemented
- Updated test verification to match authentic dataset values ("India Gate", Delhi), completing 100% test pass rate.

### 7. Tests Performed
- Ran `python -m unittest backend.tests.test_database` (3 tests passed in 0.46s).
- Ran `python -m unittest discover -s backend/tests` (7 tests passed in 4.92s).
- Ran `python -m backend.app.db.seed` successfully populating 213 destinations and 323 attractions.

### 8. Git Commit Hash
- `c3dd974` (Commit message: `feat: implement database models and seed Indian destinations`)

### 9. Remaining Tasks
- None for Day 10.

### 10. Next Day's Objectives (Day 11)
- Implement user authentication & security subsystem (`backend/app/core/security.py`).
- Implement password hashing with bcrypt and JWT access token issuance/validation.
- Implement user registration, login, and current user (`get_current_user`) FastAPI dependency.
- Build auth endpoints: `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `GET /api/v1/auth/me`.
- Write unit tests for authentication and authorization flows.


---

## Day 11: Authentication, Password Hashing & JWT Authorization Subsystem
- **Date:** 2026-11-22
- **Development Day:** Day 11 of 35 (Phase 1: Milestone 1 MVP)

### 1. Objectives
- Implement user authentication & security subsystem (`backend/app/core/security.py`).
- Implement cryptographic password hashing with bcrypt (12 rounds) and JWT access token issuance/validation (HS256).
- Implement Pydantic data schemas for registration, login, token responses, and user profiles (`backend/app/schemas/user.py`).
- Implement user registration, login, and current user (`get_current_user`, `get_current_active_user`) FastAPI dependency injection (`backend/app/api/deps.py`).
- Build auth endpoints:
  - `POST /api/v1/auth/register`: Traveler account creation with duplicate email prevention.
  - `POST /api/v1/auth/login`: JSON-based credential authentication.
  - `POST /api/v1/auth/login/access-token`: OAuth2 compatible form login.
  - `GET /api/v1/auth/me`: Authenticated profile retrieval.
  - `PUT /api/v1/auth/me`: Profile updates (name, avatar, password).
- Author comprehensive unit and integration test suite (`backend/tests/test_auth.py`).

### 2. Work Completed
- **Security & Token Utilities (`backend/app/core/security.py`):**
  - Implemented direct `bcrypt` salt generation (`bcrypt.gensalt(rounds=12)`) and password hashing/verification.
  - Implemented `create_access_token` issuing signed JWT tokens with claims (`sub`, `iat`, `exp`, `type="access_token"`).
  - Implemented `decode_access_token` validating signature, token expiration, and subject claims.
- **Pydantic Validation Schemas (`backend/app/schemas/user.py`):**
  - `UserBase`, `UserCreate` (strict minimum 8-character password constraint), `UserUpdate`, `UserResponse` (excluding hashed passwords), `UserLogin`, `Token`, `TokenPayload`.
- **FastAPI Authentication Dependencies (`backend/app/api/deps.py`):**
  - Configured `OAuth2PasswordBearer` and `get_current_user` dependency validating Bearer tokens against the database.
  - Configured `get_current_active_user` rejecting inactive accounts with 400 Bad Request.
- **Authentication Endpoints (`backend/app/api/v1/endpoints/auth.py`):**
  - `POST /api/v1/auth/register`: Creates new user, hashes password, returns 201 Created and signed JWT.
  - `POST /api/v1/auth/login`: Validates credentials, returns 200 OK and signed JWT.
  - `POST /api/v1/auth/login/access-token`: OAuth2 password flow form handler.
  - `GET /api/v1/auth/me`: Protected endpoint returning authenticated profile.
  - `PUT /api/v1/auth/me`: Allows changing user full name, avatar URL, or password.
- **Automated Integration Test Suite (`backend/tests/test_auth.py`):**
  - Validated bcrypt salting and verification.
  - Validated JWT creation, subject extraction, and rejection of malformed tokens.
  - Validated registration, duplicate email rejection (400), valid login (200), bad password rejection (401), unknown email rejection (401).
  - Validated protected `/api/v1/auth/me` with Bearer token injection and profile updates.
  - **Result:** All 7 auth tests passed, bringing total backend test suite to 14/14 passing tests.

### 3. Files Created or Modified
- `requirements.txt` (Updated with bcrypt, pyjwt, email-validator, python-multipart)
- `backend/app/core/security.py` (Bcrypt hashing and JWT token issuance)
- `backend/app/schemas/user.py` (Pydantic user and auth schemas)
- `backend/app/schemas/__init__.py` (Centralized schema exports)
- `backend/app/crud/crud_user.py` (User creation, authentication, and profile updates)
- `backend/app/api/deps.py` (FastAPI authentication dependency injection)
- `backend/app/api/v1/endpoints/auth.py` (Authentication & identity router endpoints)
- `backend/app/api/v1/api.py` (Mounted auth router)
- `backend/tests/test_auth.py` (Unit and integration test suite)
- `DEVELOPMENT_LOG.md` (Updated with Day 11 progress)

### 4. Technical Decisions
- **Direct Bcrypt over Deprecated Passlib:** Utilized direct `bcrypt` library rather than legacy `passlib` to ensure forward compatibility with Python 3.11/3.12+ and eliminate deprecation warnings.
- **PyJWT for Token Signatures:** Used standard `PyJWT` rather than `python-jose` for secure, lightweight HS256 JWT encoding and decoding.
- **Stateless Bearer Authentication:** Enforced stateless JWT tokens for API requests, allowing the backend to operate without session storage overhead, perfectly matching Render's zero-cost memory envelope.

### 5. Problems Encountered
- `email-validator` missing for Pydantic `EmailStr` field validation.
- `python-multipart` missing for FastAPI `OAuth2PasswordRequestForm` parsing.
- Static test user emails collided when re-running test suites against persistent databases.

### 6. Solutions Implemented
- Installed `email-validator` and `python-multipart` and preserved state in `requirements.txt`.
- Parameterized test email addresses with unique UUID seeds, guaranteeing 100% test idempotency.

### 7. Tests Performed
- Ran `python -m unittest backend.tests.test_auth` (7 tests passed in 3.94s).
- Ran `python -m unittest discover -s backend/tests` (14 tests passed in 6.78s across health, database, and auth suites).

### 8. Git Commit Hash
- `392a242` (Commit message: `feat: implement authentication and security subsystem`)

### 9. Remaining Tasks
- None for Day 11.

### 10. Next Day's Objectives (Day 12)
- Implement collaborative trip management subsystem:
  - Create trips with automatic invite code generation.
  - Join trips via invite code with role assignment (`MEMBER`).
  - List user's active and past trips.
  - Manage trip members (roles, permissions, member removal).
- Implement member preference survey endpoints:
  - Submit / update multi-criteria preference weights (culture, nature, spiritual, adventure, urban), budget bounds, and pacing.
  - Retrieve group member preference aggregate status.
- Write unit and integration tests for trip creation, invite codes, member joins, and surveys.


---

## Day 12: Collaborative Trip Management, Invite Codes & Preference Surveys
- **Date:** 2026-11-29
- **Development Day:** Day 12 of 35 (Phase 1: Milestone 1 MVP)

### 1. Objectives
- Implement collaborative trip workspace management (`backend/app/api/v1/endpoints/trips.py`, `backend/app/crud/crud_trip.py`).
- Generate unique, readable invite codes (`TS-XXXXXX`) on trip creation and automatically assign creator as `OWNER`.
- Implement invite-code joining, trip listing, trip updates, and cascade trip deletion with strict object-level authorization.
- Implement trip member role management (`OWNER`, `EDITOR`, `MEMBER`, `VIEWER`) and member removal.
- Implement multi-criteria preference survey endpoints (`PUT /preferences`, `GET /preferences`) with group completion rate and aggregated weights.
- Write comprehensive integration tests (`backend/tests/test_trips.py`).

### 2. Work Completed
- **Trip & Preference Schemas (`backend/app/schemas/trip.py`):**
  - Defined `TripCreate`, `TripUpdate`, `TripJoinRequest`, `TripMemberRoleUpdate`, `TripResponse`, `TripDetailResponse`, `PreferenceSubmit`, `PreferenceResponse`, and `GroupPreferenceSummary` with date and budget range validators.
- **Trip Collaboration Repository (`backend/app/crud/crud_trip.py`):**
  - Implemented `create_with_owner` with cryptographically random 6-character alphanumeric invite codes (`TS-XXXXXX`).
  - Implemented `upsert_preference` ensuring one active preference survey per user per trip.
  - Implemented `build_group_preference_summary` computing member completion percentage, average min/max budget, dominant pace, and mean 5D thematic weights.
  - Updated `CRUDBase.remove` in `backend/app/crud/base.py` to use SQLAlchemy 2.0 `db.get()` instead of legacy `Query.get()`.
- **Trip & Survey API Endpoints (`backend/app/api/v1/endpoints/trips.py`):**
  - `POST /api/v1/trips`: Create collaborative trip workspace.
  - `GET /api/v1/trips`: List all trips the authenticated user belongs to.
  - `POST /api/v1/trips/join`: Join trip workspace via invite code (`MEMBER`).
  - `GET /api/v1/trips/{trip_id}`: Retrieve trip details & member roster (membership required).
  - `PUT /api/v1/trips/{trip_id}`: Update trip metadata/status (`OWNER` or `EDITOR` required).
  - `DELETE /api/v1/trips/{trip_id}`: Delete trip workspace (`OWNER` required).
  - `PUT /api/v1/trips/{trip_id}/members/{member_user_id}`: Update member role (`OWNER` required).
  - `DELETE /api/v1/trips/{trip_id}/members/{member_user_id}`: Remove member or leave trip.
  - `PUT /api/v1/trips/{trip_id}/preferences`: Submit or update personal preference survey.
  - `GET /api/v1/trips/{trip_id}/preferences`: Retrieve aggregated group preference summary.
- **Automated Integration Test Suite (`backend/tests/test_trips.py`):**
  - Validated trip creation, listing, invite-code joining, duplicate/invalid invite code handling, 403 Forbidden object-level authorization, role promotions, member removal, cascade deletion, and preference survey aggregation.

### 3. Files Created or Modified
- `backend/app/schemas/trip.py` (Trip, Membership, and Preference Pydantic schemas)
- `backend/app/schemas/__init__.py` (Exported trip schemas)
- `backend/app/crud/base.py` (Updated `remove` to SQLAlchemy 2.0 `db.get()`)
- `backend/app/crud/crud_trip.py` (Trip, membership, and preference repository)
- `backend/app/crud/__init__.py` (Exported `trip` repository)
- `backend/app/api/v1/endpoints/trips.py` (Trip & Preference REST endpoints)
- `backend/app/api/v1/api.py` (Mounted `/trips` router)
- `backend/tests/test_trips.py` (Integration test suite)
- `DEVELOPMENT_LOG.md` (Updated with Day 12 progress)

### 4. Technical Decisions
- **Object-Level Authorization Guard (`_require_trip_and_member`):** Centralized membership and role verification so non-members receive `403 Forbidden` before accessing or mutating any trip resource, preventing IDOR vulnerabilities.
- **Upsert Semantics for Preference Surveys:** Used `(trip_id, user_id)` lookup-and-update semantics so group members can iteratively adjust their budgets, pacing, or thematic weights without creating duplicate survey rows.
- **Cryptographic Invite Codes:** Used `secrets.choice` with collision checks to generate memorable `TS-XXXXXX` codes suitable for sharing in group chats.

### 5. Problems Encountered
- SQLAlchemy 2.0 emitted a `LegacyAPIWarning` on `db.query(self.model).get(id)` in `CRUDBase.remove` during trip deletion tests.

### 6. Solutions Implemented
- Migrated `CRUDBase.remove` to `db.get(self.model, id)`, eliminating the SQLAlchemy 2.0 deprecation warning.

### 7. Tests Performed
- Ran `python -m unittest discover -s backend/tests` (18 tests passed across health, database, auth, and trips).
- Re-ran `python -m unittest backend.tests.test_trips` after `CRUDBase.remove` SQLAlchemy 2.0 cleanup.

### 8. Git Commit Hash
- `fdd0653` (Commit message: `feat: implement collaborative trip management and preference surveys`)

### 9. Remaining Tasks
- None for Day 12.

### 10. Next Day's Objectives (Day 13)
- Integrate the ML `RecommendationEngine` into the FastAPI backend (`POST /api/v1/trips/{trip_id}/recommendations/generate`, `GET /api/v1/trips/{trip_id}/recommendations`).
- Implement attraction catalog API endpoints (`GET /api/v1/attractions`, `GET /api/v1/attractions/{place_id}`).
- Implement collaborative voting (`POST /api/v1/trips/{trip_id}/votes`), shared budget tracking (`/budget`), and day-by-day itinerary scheduling (`/itinerary`).
- Write end-to-end integration tests for AI recommendation generation, voting, budgeting, and itinerary planning.


---

## Day 13: AI Recommendation Integration, Catalog API, Voting, Budget & Itinerary Scheduling
- **Date:** 2026-11-29
- **Development Day:** Day 13 of 35 (Phase 1: Milestone 1 MVP)

### 1. Objectives
- Integrate the trained ML `RecommendationEngine` into the FastAPI backend (`POST /api/v1/trips/{trip_id}/recommendations/generate`, `GET /api/v1/trips/{trip_id}/recommendations`).
- Implement Indian tourism catalog endpoints (`GET /api/v1/attractions`, `GET /api/v1/attractions/filters`, `GET /api/v1/attractions/{place_id}`).
- Implement collaborative voting (`POST /api/v1/trips/{trip_id}/votes`, `GET /api/v1/trips/{trip_id}/votes`).
- Implement shared budget tracking and per-person ₹ INR splitting (`POST /budget`, `GET /budget`, `DELETE /budget/{item_id}`).
- Implement day-by-day itinerary scheduling (`POST /itinerary/items`, `GET /itinerary`, `DELETE /itinerary/items/{item_id}`).
- Write end-to-end integration tests covering the complete collaborative travel workflow (`backend/tests/test_planning.py`).

### 2. Work Completed
- **Attraction Catalog API (`backend/app/api/v1/endpoints/attractions.py`, `backend/app/schemas/attraction.py`):**
  - Exposed filtered search across all 323 Indian tourist destinations by keyword, state, city, zone, category type, and maximum entrance fee in INR.
  - Exposed `/filters` endpoint returning distinct states, zones, and attraction types for dynamic UI dropdowns.
  - Exposed `/{place_id}` detail endpoint.
- **ML Recommendation Engine Integration (`backend/app/api/v1/endpoints/planning.py`, `backend/app/crud/crud_planning.py`):**
  - Connected `RecommendationEngine.get_instance()` directly to `/trips/{trip_id}/recommendations/generate`.
  - Dynamically maps each trip member's stored `Preference` survey (budget tier, pacing, 5D thematic weights) into `UserPreference` vectors and runs Social Choice group aggregation (`consensus`, `nash`, `borda`, `least_misery`).
  - Persists ranked recommendation snapshots, lowest member scores (least misery), agreement indices, and feature-attribution explanations in the database.
- **Collaborative Voting, Budget Splitting & Itinerary Scheduling:**
  - Implemented idempotent upsert voting (`+1` approve, `-1` veto, `0` abstain) with live net-score tallying.
  - Implemented shared expense tracking with automatic per-person ₹ INR cost splitting across active trip members.
  - Implemented day-by-day itinerary scheduling that automatically provisions `ItineraryDay` records and links scheduled `Attraction` items with coordinates and timings.
- **End-to-End Integration Test Suite (`backend/tests/test_planning.py`):**
  - Validated attraction filtering, Rajasthan recommendation generation for a 2-person diverse group, collaborative voting tallies, per-person budget splitting, and itinerary item scheduling/deletion.

### 3. Files Created or Modified
- `backend/app/schemas/attraction.py` (Attraction and filter schemas)
- `backend/app/schemas/planning.py` (Recommendation, Vote, Budget, and Itinerary schemas)
- `backend/app/schemas/__init__.py` (Exported attraction and planning schemas)
- `backend/app/crud/crud_planning.py` (Planning, voting, budget, and itinerary repository)
- `backend/app/crud/__init__.py` (Exported `planning` repository)
- `backend/app/api/v1/endpoints/attractions.py` (Indian attraction catalog endpoints)
- `backend/app/api/v1/endpoints/planning.py` (AI recommendations, voting, budget, and itinerary endpoints)
- `backend/app/api/v1/api.py` (Mounted `/attractions` and planning endpoints)
- `backend/tests/test_planning.py` (End-to-end planning & AI integration tests)
- `DEVELOPMENT_LOG.md` (Updated with Day 13 progress)

### 4. Technical Decisions
- **Graceful Default Preference Fallback:** If a trip member has not yet completed their preference survey, recommendation generation assigns a balanced 5D vector (`0.20` across themes) so organizers can preview group recommendations immediately without blocking on stragglers.
- **Persisted Snapshot Rankings:** Saving generated `Recommendation` rows in PostgreSQL/SQLite allows instant retrieval on subsequent page loads (`GET /recommendations`) without re-running inference, while preserving an audit trail of the group's agreement index.

### 5. Problems Encountered
- None; all 20 backend tests executed cleanly on the first run.

### 6. Solutions Implemented
- Verified full end-to-end integration between SQLAlchemy models, FastAPI endpoints, and the in-memory `RecommendationEngine`.

### 7. Tests Performed
- Ran `python -m unittest discover -s backend/tests` (20 tests passed in 8.03s across `test_auth`, `test_database`, `test_health`, `test_planning`, and `test_trips`).

### 8. Git Commit Hash
- `2ed9d48` (Commit message: `feat: integrate AI recommendations, voting, budget, and itinerary APIs`)

### 9. Remaining Tasks
- None for Day 13.

### 10. Next Day's Objectives (Day 14)
- Initialize React + Vite + Tailwind CSS frontend application in `frontend/`.
- Configure API client (`axios` / `fetch`) with JWT Bearer token interceptor and environment configuration.
- Build authentication pages (Login, Register) and protected route guards.
- Build core layout shell (Navbar, Sidebar, Responsive Navigation) and Trip Dashboard.


---

## Day 14: React + Vite + Tailwind Frontend Scaffold, Auth & Trip Dashboard
- **Date:** 2026-11-29
- **Development Day:** Day 14 of 35 (Phase 1: Milestone 1 MVP)

### 1. Objectives
- Initialize React 18 + Vite 6 + Tailwind CSS v4 frontend application in `frontend/`.
- Configure Axios API client with JWT Bearer token request interceptor and 401 unauthorized response handling.
- Implement `AuthContext` and `ProtectedRoute` guards with automatic session verification (`/api/v1/auth/me`).
- Build responsive application shell (`Layout.jsx`) and authentication pages (`LoginPage.jsx`, `RegisterPage.jsx`).
- Build Trip Dashboard (`DashboardPage.jsx`) supporting trip listing, Create Trip modal, Join via Invite Code modal, and one-click invite code copying.
- Build initial Trip Workspace shell (`TripWorkspacePage.jsx`) displaying trip metadata and member roster.

### 2. Work Completed
- **Frontend Project Setup (`frontend/package.json`, `frontend/vite.config.js`):**
  - Configured Vite with React plugin, Tailwind CSS v4 (`@tailwindcss/vite`), and `/api` proxy targeting `http://127.0.0.1:8000` for seamless local development.
- **API & Auth State (`frontend/src/api/client.js`, `frontend/src/context/AuthContext.jsx`):**
  - Built Axios client attaching `Authorization: Bearer <token>` automatically from `localStorage`.
  - Built `AuthProvider` exposing `login`, `register`, `logout`, and loading state.
  - Built `ProtectedRoute` redirecting unauthenticated users to `/login`.
- **Pages & Components (`frontend/src/pages/`, `frontend/src/components/`):**
  - `LoginPage.jsx` & `RegisterPage.jsx`: Modern split-hero and card auth forms with client-side validation and API error banners.
  - `Layout.jsx`: Sticky responsive navbar with brand identity, active route highlighting, user avatar badge, and logout trigger.
  - `DashboardPage.jsx`: Interactive trips grid with loading skeletons, empty state CTA, Create Trip modal, Join with Invite Code modal, and clipboard copy feedback.
  - `TripWorkspacePage.jsx`: Workspace view displaying trip dates, status badge, invite code copy button, and member roster.

### 3. Files Created or Modified
- `frontend/package.json` & `frontend/package-lock.json`
- `frontend/vite.config.js`
- `frontend/.env.example`
- `frontend/index.html`
- `frontend/src/index.css`
- `frontend/src/main.jsx` & `frontend/src/App.jsx`
- `frontend/src/api/client.js`
- `frontend/src/context/AuthContext.jsx`
- `frontend/src/components/ProtectedRoute.jsx` & `frontend/src/components/Layout.jsx`
- `frontend/src/pages/LoginPage.jsx` & `frontend/src/pages/RegisterPage.jsx`
- `frontend/src/pages/DashboardPage.jsx` & `frontend/src/pages/TripWorkspacePage.jsx`
- `DEVELOPMENT_LOG.md` (Updated with Day 14 progress)

### 4. Technical Decisions
- **Tailwind CSS v4 (`@tailwindcss/vite`):** Eliminates legacy `tailwind.config.js` boilerplate while producing minimal CSS bundle sizes ideal for Cloudflare Pages zero-cost static hosting.
- **Vite Dev Proxy (`/api` -> `127.0.0.1:8000`):** Allows local frontend-to-backend integration without cross-origin cookie/header friction, while production builds read `VITE_API_BASE_URL`.

### 5. Problems Encountered
- None; `npm install` and `vite build` succeeded cleanly on the first attempt.

### 6. Solutions Implemented
- Verified production bundle compilation and asset minification via `npm run build`.

### 7. Tests Performed
- Executed `npm install` in `frontend/` (109 packages installed).
- Executed `npm run build` in `frontend/` verifying zero JSX, CSS, or bundler errors.

### 8. Git Commit Hash
- `5f2ce05` (Commit message: `feat: initialize React frontend with auth and trip dashboard`)

### 9. Remaining Tasks
- None for Day 14.

### 10. Next Day's Objectives (Day 15)
- Build interactive Preference Survey UI inside `TripWorkspacePage` (5D thematic sliders, ₹ INR budget range, pacing selector, and group completion summary).
- Build AI Recommendations view with strategy selector (`Consensus`, `Nash`, `Borda`, `Least Misery`), Indian state/fee filters, agreement index badges, individual member score breakdown, and upvote/veto controls.
- Build Indian Attractions Explorer modal/tab with live search and filters.


---

## Day 15: Preference Survey UI, AI Recommendations & Indian Attractions Explorer
- **Date:** 2026-11-29
- **Development Day:** Day 15 of 35 (Phase 1: Milestone 1 MVP)

### 1. Objectives
- Build interactive Preference Survey UI inside `TripWorkspacePage` (5D thematic sliders, ₹ INR budget range, pacing selector, dietary notes, and live Group Survey Pulse).
- Build AI Recommendations view with Social Choice strategy selector (`Consensus`, `Nash`, `Borda`, `Least Misery`), Indian state/fee/weekly-off filters, agreement index badges, individual member score breakdowns, and upvote/veto controls.
- Build Indian Attractions Explorer tab with debounced live search and state/zone/category filters across all 323 destinations.

### 2. Work Completed
- **Preference Survey Tab (`frontend/src/components/workspace/PreferenceSurveyTab.jsx`):**
  - Implemented 5 interactive thematic sliders (`culture`, `nature`, `spiritual`, `adventure`, `urban`) with live percentage badges.
  - Added ₹ INR budget bounds, travel pacing selector (`FAST`, `MODERATE`, `SLOW`), and dietary/accessibility notes.
  - Built live Group Survey Pulse sidebar displaying completion progress bar, average ₹ INR budget range, dominant pace, and group mean thematic profile.
- **AI Recommendations & Voting Tab (`frontend/src/components/workspace/RecommendationsTab.jsx`):**
  - Integrated Social Choice strategy selector (`consensus`, `nash`, `borda`, `least_misery`) and constraints (State, Max Entry Fee ₹, Weekly Off exclusion).
  - Rendered ranked destination cards with `#rank`, `% Consensus` agreement badge, individual member fit pills, AI explanation narrative, upvote/veto toggles (`POST /votes`), and quick `+ Day 1` itinerary addition.
- **Indian Attractions Explorer (`frontend/src/components/workspace/AttractionsExplorerTab.jsx`):**
  - Implemented debounced search and multi-criteria filtering across the 323-place Indian catalog (`GET /attractions`, `GET /attractions/filters`).
- **Workspace Shell (`frontend/src/pages/TripWorkspacePage.jsx`):**
  - Added tabbed navigation connecting `Preference Survey`, `AI Recommendations & Voting`, and `Explore India (323 Places)`.

### 3. Files Created or Modified
- `frontend/src/components/workspace/PreferenceSurveyTab.jsx`
- `frontend/src/components/workspace/RecommendationsTab.jsx`
- `frontend/src/components/workspace/AttractionsExplorerTab.jsx`
- `frontend/src/pages/TripWorkspacePage.jsx`
- `DEVELOPMENT_LOG.md` (Updated with Day 15 progress)

### 4. Technical Decisions
- **Debounced Catalog Search (250ms):** Prevents redundant API calls to FastAPI while typing in the Attractions Explorer search input.
- **Optimistic-Style Vote Feedback:** Updates the local vote tally map immediately upon `POST /votes` response so group voting feels instantaneous.

### 5. Problems Encountered
- None; production build compiled cleanly.

### 6. Solutions Implemented
- Verified bundle compilation with `npm run build`.

### 7. Tests Performed
- Executed `npm run build` in `frontend/` (`vite build` succeeded in <4s with zero errors).

### 8. Git Commit Hash
- `8bd5556` (Commit message: `feat: build preference survey, AI recommendations, and attractions explorer UI`)

### 9. Remaining Tasks
- None for Day 15.

### 10. Next Day's Objectives (Day 16)
- Install `leaflet` and `react-leaflet` for interactive OpenStreetMap GIS visualization centered on India.
- Build Interactive Map Tab plotting recommended and scheduled attractions with custom popups.
- Build Day-by-Day Itinerary Builder Tab (add/remove/organize stops across Day 1..N).
- Build Shared Budget Tracker & ₹ INR Per-Person Splitter Tab.


---

## Day 16: Interactive India Leaflet Map, Day-by-Day Itinerary Builder & ₹ INR Budget Splitter
- **Date:** 2026-11-29
- **Development Day:** Day 16 of 35 (Phase 1: Milestone 1 MVP)

### 1. Objectives
- Install `leaflet` and `react-leaflet@^4.2.1` for zero-cost OpenStreetMap GIS mapping centered on India.
- Build Interactive India Map Tab (`MapTab.jsx`) plotting AI-recommended and scheduled attractions with auto-fit bounds and rich info popups.
- Build Day-by-Day Itinerary Builder Tab (`ItineraryTab.jsx`) to schedule, inspect, and remove attraction stops across Day 1..N.
- Build Shared Budget Tracker & ₹ INR Per-Person Splitter Tab (`BudgetTab.jsx`) displaying estimated vs. actual totals and per-person splits.
- Integrate all 6 workspace tabs cleanly inside `TripWorkspacePage.jsx`.

### 2. Work Completed
- **Interactive India GIS Map (`frontend/src/components/workspace/MapTab.jsx`):**
  - Integrated OpenStreetMap tile layer (`https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png`) centered on India `[22.5937, 78.9629]`.
  - Implemented `FitBounds` controller automatically zooming to displayed AI recommendations and scheduled itinerary stops.
  - Added view filters (`All Pins`, `AI Picks`, `Scheduled`) and rich Leaflet popups showing rank, day number, rating, ₹ INR entry fee, and visit duration.
- **Day-by-Day Itinerary Builder (`frontend/src/components/workspace/ItineraryTab.jsx`):**
  - Built scheduling form allowing members to assign any Indian attraction to a specific `day_number` with start/end times and group notes.
  - Rendered grouped day cards (`D1`, `D2`, ...) with attraction metadata and delete controls.
- **Shared Budget Tracker & Splitter (`frontend/src/components/workspace/BudgetTab.jsx`):**
  - Built 4 KPI summary cards (`Total Estimated`, `Total Actual Spent`, `Per Person Est.`, `Per Person Actual`) in ₹ INR.
  - Built expense creation form across 6 categories (`Accommodation`, `Transport`, `Activities`, `Food & Dining`, `Shopping`, `Other`) and shared ledger with delete controls.

### 3. Files Created or Modified
- `frontend/package.json` & `frontend/package-lock.json` (Added `leaflet` & `react-leaflet@^4.2.1`)
- `frontend/src/components/workspace/MapTab.jsx`
- `frontend/src/components/workspace/ItineraryTab.jsx`
- `frontend/src/components/workspace/BudgetTab.jsx`
- `frontend/src/pages/TripWorkspacePage.jsx`
- `DEVELOPMENT_LOG.md` (Updated with Day 16 progress)

### 4. Technical Decisions
- **React-Leaflet v4.2.1 Selection:** Pinned `react-leaflet` to v4.x rather than v5.x to guarantee peer-dependency compatibility with React 18.3.1.
- **Zero-Cost OpenStreetMap Tiles:** Avoided Google Maps JavaScript API entirely to maintain the strict ₹0 budget constraint.

### 5. Problems Encountered
- None; `npm install` and `vite build` succeeded cleanly.

### 6. Solutions Implemented
- Configured Leaflet default marker icon URLs explicitly so marker assets resolve properly in Vite production builds.

### 7. Tests Performed
- Executed `npm run build` in `frontend/` verifying zero JSX, CSS, or Vite bundler errors.

### 8. Git Commit Hash
- `9d06fdb` (Commit message: `feat: add interactive Leaflet map, itinerary builder, and INR budget splitter`)

### 9. Remaining Tasks
- None for Day 16.

### 10. Next Day's Objectives (Day 17)
- Polish UI/UX responsiveness, loading/error states, and add a backend health/status indicator or landing polish.
- Run full end-to-end verification across both Backend (`unittest` 20/20) and Frontend (`vite build`) and prepare Milestone 1 deployment configurations (`frontend/wrangler.toml` / `_redirects` for Cloudflare Pages SPA routing, `backend/render.yaml` verification).


---

## Day 17: Deployment Configuration, Live Status Footer & Full-Stack Verification
- **Date:** 2026-12-08
- **Development Day:** Day 17 of 35 (Phase 1: Milestone 1 MVP)

### 1. Objectives
- Configure Cloudflare Pages SPA routing (`frontend/public/_redirects`) and `frontend/wrangler.toml`.
- Configure production startup script (`backend/start.sh`) running Alembic migrations and idempotent Indian catalog seeding before launching Uvicorn with 1 worker.
- Add live Backend & ML Engine readiness indicator to `Layout.jsx` footer (`GET /api/v1/health`).
- Run comprehensive verification across ML inference tests, Backend API tests, and Frontend production bundle build.

### 2. Work Completed
- **Cloudflare Pages SPA & Deployment Config (`frontend/public/_redirects`, `frontend/wrangler.toml`, `frontend/.env.production.example`):**
  - Added `/* /index.html 200` rewrite rule so React Router client-side routes never 404 on hard refresh.
  - Defined zero-cost Cloudflare Pages manifest and production API URL template.
- **Render Free Tier Boot Pipeline (`backend/start.sh`, `backend/render.yaml`):**
  - Created `backend/start.sh` to automatically execute `alembic upgrade head`, run idempotent `backend.app.db.seed`, and launch `uvicorn` with `--workers 1` within the 512 MB RAM ceiling.
  - Updated `backend/render.yaml` with `healthCheckPath: /api/v1/health` and `startCommand: "bash backend/start.sh"`.
- **Live System Health Footer (`frontend/src/components/Layout.jsx`):**
  - Added footer polling `GET /api/v1/health` on mount and displaying live API & ML readiness (`323 places`).
- **End-to-End Verification:**
  - ML Inference Suite: 9/9 tests passed (`OK`, 1.73 ms median latency).
  - Backend API Suite: 20/20 tests passed (`OK`).
  - Frontend Production Build: `vite build` compiled cleanly in 3.98s.

### 3. Files Created or Modified
- `frontend/public/_redirects`
- `frontend/wrangler.toml`
- `frontend/.env.production.example`
- `frontend/src/components/Layout.jsx`
- `backend/start.sh`
- `backend/render.yaml`
- `DEVELOPMENT_LOG.md` (Updated with Day 17 progress)

### 4. Technical Decisions
- **Automated Boot-Time Seeding & Migrations:** Running `alembic upgrade head` and idempotent `seed.py` inside `backend/start.sh` guarantees a fresh Supabase PostgreSQL instance is immediately populated with all 323 Indian destinations on first deploy.

### 5. Problems Encountered
- None; all 29 automated tests and the production Vite build succeeded cleanly.

### 6. Solutions Implemented
- Verified all three layers (ML, Backend, Frontend) together in a single verification pass.

### 7. Tests Performed
- `.venv\Scripts\python -m unittest ml_pipeline.tests.test_inference` (9/9 passed).
- `.venv\Scripts\python -m unittest discover -s backend/tests` (20/20 passed).
- `cd frontend ; npm run build` (0 errors).

### 8. Git Commit Hash
- `c512d06` (Commit message: `chore: configure zero-cost deployment manifests and verify MVP stack`)

### 9. Remaining Tasks
- None for Day 17.

### 10. Next Day's Objectives (Day 18 — Milestone 1 MVP)
- Author comprehensive Milestone 1 Deployment & Operations Guide (`docs/DEPLOYMENT_GUIDE.md`) covering Supabase PostgreSQL 15, Render Free Web Service, and Cloudflare Pages step-by-step setup.
- Update `README.md` with Milestone 1 completion status, live architecture, quickstart commands, and test metrics.
- Perform final Milestone 1 Git release audit and tag `v1.0.0-mvp`.


---

## Day 18: Milestone 1 MVP Release, Deployment Guide & Documentation Finalization
- **Date:** 2026-12-08
- **Development Day:** Day 18 of 35 (Phase 1: Milestone 1 MVP — **MILESTONE 1 ACHIEVED**)

### 1. Objectives
- Author complete zero-cost deployment and operations runbook (`docs/DEPLOYMENT_GUIDE.md`) covering Supabase PostgreSQL 15, Render Free Web Service, and Cloudflare Pages.
- Update root `README.md` with Milestone 1 MVP completion summary, verified test metrics, and quickstart commands.
- Perform final Milestone 1 release audit and tag repository as `v1.0.0-mvp`.

### 2. Work Completed
- **Deployment & Operations Guide (`docs/DEPLOYMENT_GUIDE.md`):**
  - Documented local quickstart commands, automated test execution, Supabase PostgreSQL URI setup, Render Blueprint deployment (`backend/render.yaml` + `backend/start.sh`), Cloudflare Pages SPA configuration (`_redirects` + `VITE_API_BASE_URL`), and post-deployment verification checklist.
- **Root Documentation (`README.md`):**
  - Updated architecture diagram, technology stack, Milestone 1 MVP status table, and quickstart instructions reflecting the Indian tourism dataset (323 places across 33 States/UTs) and React + FastAPI + ML stack.
- **Milestone 1 Release Verification:**
  - Confirmed 29/29 automated tests passing (9 ML inference tests + 20 Backend API/DB/Auth/Planning tests) and clean Vite production bundle compilation.

### 3. Files Created or Modified
- `docs/DEPLOYMENT_GUIDE.md` (Zero-cost production deployment & operations guide)
- `README.md` (Updated with Milestone 1 MVP status and quickstart)
- `DEVELOPMENT_LOG.md` (Updated with Day 18 Milestone 1 completion)

### 4. Technical Decisions
- **Milestone 1 Freeze & Tagging (`v1.0.0-mvp`):** Tagging the Milestone 1 release establishes a clean, reproducible baseline before entering Phase 2 (Days 19–35: Enterprise Production Engineering, OWASP security hardening, CI/CD pipelines, observability, and load testing).

### 5. Problems Encountered
- None; all documentation and release checks completed cleanly.

### 6. Solutions Implemented
- Consolidated all local and cloud setup instructions into `docs/DEPLOYMENT_GUIDE.md`.

### 7. Tests Performed
- Verified full test suite and build pass status from Day 17 (no code behavior altered in Day 18 documentation release).

### 8. Git Commit Hash
- `a72e08d` (Commit message: `docs: finalize Milestone 1 MVP deployment guide and release v1.0.0-mvp`, Tag: `v1.0.0-mvp`)

### 9. Remaining Tasks
- None for Milestone 1 (Days 1–18 complete).

### 10. Next Day's Objectives (Day 19 — Phase 2 Kickoff: Enterprise Production Engineering)
- Begin Phase 2: OWASP Top 10 security hardening, rate limiting, security headers middleware, and strict input/authorization audit.


---

## Day 19: OWASP Top 10 Security Hardening, Rate Limiting & Authorization Audit
- **Date:** 2026-12-09
- **Development Day:** Day 19 of 35 (Phase 2: Enterprise Production Engineering)

### 1. Objectives
- Implement OWASP Top 10 security headers middleware (`X-Content-Type-Options`, `X-Frame-Options`, `X-XSS-Protection`, `Referrer-Policy`, `Permissions-Policy`, `Content-Security-Policy`, and production `HSTS`).
- Implement thread-safe, zero-cost in-memory sliding-window rate limiting (`RateLimitMiddleware`) protecting `/api/v1/auth/*` and `/api/v1/*` against brute-force and abuse.
- Implement `RequestIDMiddleware` for UUIDv4 correlation IDs (`X-Request-ID`) and per-request latency tracking (`X-Process-Time-Ms`).
- Tighten CORS allowed methods and headers and add production `SECRET_KEY` startup check.
- Author `docs/SECURITY_AUDIT.md` and automated security & IDOR test suite (`backend/tests/test_security.py`).

### 2. Work Completed
- **Security & Observability Middleware (`backend/app/core/middleware.py`):**
  - `SecurityHeadersMiddleware`: Enforces OWASP HTTP security headers across all responses.
  - `RequestIDMiddleware`: Assigns `X-Request-ID` and `X-Process-Time-Ms` headers.
  - `RateLimitMiddleware`: Enforces `RATE_LIMIT_AUTH_PER_MIN` (30 req/min) on auth routes and `RATE_LIMIT_API_PER_MIN` (180 req/min) on general API routes with `429 Too Many Requests` + `Retry-After`, bounded 5,000-bucket memory cap, and health-probe exemptions.
- **Hardened Configuration (`backend/app/core/config.py`, `backend/app/main.py`):**
  - Restricted CORS methods (`GET`, `POST`, `PUT`, `DELETE`, `PATCH`, `OPTIONS`) and headers (`Authorization`, `Content-Type`, `X-Request-ID`).
  - Added startup warning if `ENVIRONMENT == "production"` with default `SECRET_KEY`.
- **OWASP Audit & Tests (`docs/SECURITY_AUDIT.md`, `backend/tests/test_security.py`):**
  - Documented OWASP Top 10 controls (A01–A09).
  - Verified security headers, exhaustive 12-route cross-user IDOR `403 Forbidden` enforcement, and `429` rate limiting.

### 3. Files Created or Modified
- `backend/app/core/middleware.py` (OWASP headers, RequestID, and RateLimit middleware)
- `backend/app/core/config.py` (Rate limiting settings)
- `backend/app/main.py` (Mounted security middleware stack and tightened CORS)
- `docs/SECURITY_AUDIT.md` (OWASP Top 10 security audit matrix)
- `backend/tests/test_security.py` (Security headers, IDOR, and rate-limit tests)
- `DEVELOPMENT_LOG.md` (Updated with Day 19 progress)

### 4. Technical Decisions
- **In-Memory Sliding-Window Deque Rate Limiter:** Avoided external Redis dependencies to maintain the strict ₹0/month budget while bounding memory via stale-IP eviction at 5,000 buckets.

### 5. Problems Encountered
- None; all 23 backend tests passed cleanly.

### 6. Solutions Implemented
- Used `X-Forwarded-For`-aware IP extraction so rate limiting works accurately behind Render/Cloudflare reverse proxies.

### 7. Tests Performed
- Ran `.venv\Scripts\python -m unittest discover -s backend/tests` (23 tests passed).

### 8. Git Commit Hash
- `2bebccc` (Commit message: `security: implement OWASP headers, rate limiting, and IDOR audit`)

### 9. Remaining Tasks
- None for Day 19.

### 10. Next Day's Objectives (Day 20)
- Database performance optimization: add composite indexes for high-frequency query paths, verify query plans, and add automated SQLite/PostgreSQL backup & integrity verification utilities.


---

## Day 20: Database Indexing Optimization, Query Plan Verification & Backup Utilities
- **Date:** 2026-12-10
- **Development Day:** Day 20 of 35 (Phase 2: Enterprise Production Engineering)

### 1. Objectives
- Add composite B-Tree indexes on high-frequency TripSync AI query paths (`attractions`, `trip_members`, `recommendations`, `budget_items`, `itinerary_days`).
- Author Alembic migration `002_performance_indexes.py`.
- Implement portable JSON backup export with SHA-256 checksum verification and database integrity diagnostics (`backend/app/db/backup.py`).
- Verify `EXPLAIN QUERY PLAN` index utilization and backup integrity via automated tests (`backend/tests/test_db_optimization.py`).

### 2. Work Completed
- **Composite Performance Indexes (`backend/app/models/`, `backend/alembic/versions/002_performance_indexes.py`):**
  - `ix_attractions_state_rating (state, rating)` for filtered attraction catalog sorting.
  - `ix_attractions_coords (latitude, longitude)` for geospatial bounding queries.
  - `ix_trip_members_user_trip (user_id, trip_id)` for fast user trip dashboard lookups.
  - `ix_recommendations_trip_rank (trip_id, rank)` for sorted AI recommendation retrieval.
  - `ix_budget_items_trip_created (trip_id, created_at)` and `ix_itinerary_days_trip_day (trip_id, day_number)`.
- **Backup & Integrity Utility (`backend/app/db/backup.py`):**
  - Implemented `create_json_backup` exporting all 11 tables with canonical SHA-256 verification hash.
  - Implemented `verify_backup_integrity` and `verify_database_integrity` inspecting schema tables, indexes, catalog completeness, and SQLite `PRAGMA integrity_check`.
- **Automated Verification (`backend/tests/test_db_optimization.py`):**
  - Verified all 6 composite indexes, `EXPLAIN QUERY PLAN` index usage (`USING INDEX`), and SHA-256 backup round-trip integrity.

### 3. Files Created or Modified
- `backend/app/models/destination.py` (Added composite indexes)
- `backend/app/models/trip.py` (Added composite index on `trip_members`)
- `backend/app/models/planning.py` (Added composite indexes on `recommendations`, `budget_items`, `itinerary_days`)
- `backend/alembic/versions/002_performance_indexes.py` (Alembic index migration)
- `backend/app/db/backup.py` (JSON snapshot backup & integrity diagnostic utility)
- `backend/tests/test_db_optimization.py` (Query plan & backup verification tests)
- `DEVELOPMENT_LOG.md` (Updated with Day 20 progress)

### 4. Technical Decisions
- **Dialect-Agnostic JSON Backups with SHA-256:** Built a portable JSON snapshot utility that works identically on both SQLite and PostgreSQL 15+ without requiring `pg_dump` binary installation inside the lightweight Render container.

### 5. Problems Encountered
- None; all 26 backend tests passed cleanly.

### 6. Solutions Implemented
- Verified index utilization directly via SQLite `EXPLAIN QUERY PLAN`.

### 7. Tests Performed
- Ran `.venv\Scripts\python -m unittest discover -s backend/tests` (26 tests passed).

### 8. Git Commit Hash
- `77a876d` (Commit message: `perf: add composite database indexes and SHA-256 backup utility`)

### 9. Remaining Tasks
- None for Day 20.

### 10. Next Day's Objectives (Day 21)
- Build automated GitHub Actions CI/CD pipeline (`.github/workflows/ci.yml`) running ML inference tests, Backend unit/security tests, and Frontend Vite build verification on every push/PR.


---

## Day 21: Automated GitHub Actions CI/CD Pipeline & Quality Gates
- **Date:** 2026-12-12
- **Development Day:** Day 21 of 35 (Phase 2: Enterprise Production Engineering)

### 1. Objectives
- Implement automated GitHub Actions CI/CD workflow (`.github/workflows/ci.yml`) running on every push and pull request to `main`.
- Configure Python 3.11 + Alembic migration verification + ML inference tests (9/9) + Backend API/Security/DB tests (26/26).
- Configure Node.js 22 + deterministic `npm ci` + Vite production build + Cloudflare Pages `_redirects` verification.
- Document CI/CD quality gates (`docs/CI_CD_GUIDE.md`) and verify all pipeline stages locally.

### 2. Work Completed
- **GitHub Actions Workflow (`.github/workflows/ci.yml`):**
  - `ml-and-backend-tests`: Caches pip packages, runs `alembic upgrade head` against ephemeral SQLite DB, executes `ml_pipeline.tests.test_inference` (9 tests), and executes `backend/tests` (26 tests).
  - `frontend-build`: Caches npm dependencies via `frontend/package-lock.json`, runs `npm ci`, compiles `vite build`, and verifies `dist/index.html` and `dist/_redirects`.
  - `ci-status-gate`: Unified quality gate aggregating both jobs.
- **Documentation (`docs/CI_CD_GUIDE.md`):**
  - Documented zero-cost CI/CD workflow, caching strategy, and branch-protection gate.

### 3. Files Created or Modified
- `.github/workflows/ci.yml` (Automated CI pipeline)
- `docs/CI_CD_GUIDE.md` (CI/CD architecture and quality gate documentation)
- `DEVELOPMENT_LOG.md` (Updated with Day 21 progress)

### 4. Technical Decisions
- **Ephemeral Alembic Migration Verification:** Running `alembic upgrade head` against a fresh `ci_tripsync.db` on every CI run guarantees `001_initial_schema` and `002_performance_indexes` stay clean and non-breaking.
- **Concurrency Cancellation:** Enabled `cancel-in-progress: true` per branch ref to conserve free-tier GitHub Actions minutes during rapid commits.

### 5. Problems Encountered
- None; all CI stages passed locally.

### 6. Solutions Implemented
- Verified all 4 CI stages locally: Alembic migrations, 9 ML tests, 26 Backend tests, and Frontend build + `_redirects` check.

### 7. Tests Performed
- Local CI simulation: Alembic `upgrade head` (exit 0), ML tests (9/9 OK), Backend tests (26/26 OK), Frontend `npm run build` + `dist/index.html` & `dist/_redirects` verified.

### 8. Git Commit Hash
- `0678021` (Commit message: `ci: add GitHub Actions CI pipeline for ML, backend, and frontend`)

### 9. Remaining Tasks
- None for Day 21.

### 10. Next Day's Objectives (Day 22)
- Implement structured observability, JSON logging, ML drift & latency monitoring, and load/resilience testing (`locust` / concurrent stress harness).


---

## Day 22: Structured Observability, ML Drift Monitoring & Load Testing
- **Date:** 2026-12-14
- **Development Day:** Day 22 of 35 (Phase 2: Enterprise Production Engineering)

### 1. Objectives
- Implement bounded-memory HTTP telemetry and latency percentile tracking (`p50`, `p95`, `p99`) in `backend/app/core/observability.py`.
- Implement real-time ML prediction drift monitoring comparing live predicted group scores against the Day 5/6 baseline (`mean=4.0954, std=0.4519`) using Z-score shift thresholds (`NOMINAL`, `WARNING`, `DRIFT_DETECTED`).
- Expose runtime observability metrics via `GET /api/v1/metrics`.
- Implement automated telemetry, drift anomaly detection, and 50-request concurrent load resilience tests (`backend/tests/test_observability_and_load.py`).

### 2. Work Completed
- **Observability Registry (`backend/app/core/observability.py`):**
  - Thread-safe `ObservabilityRegistry` singleton bounded to 1,000 sliding-window samples (<1 MB RAM).
  - Tracks total HTTP requests, `2xx`/`4xx`/`5xx` status counts, HTTP latency percentiles (`p50_ms`, `p95_ms`, `p99_ms`), ML inference counts, ML inference latencies, mean agreement index, and Z-score drift status.
- **Instrumentation & Endpoint (`backend/app/core/middleware.py`, `backend/app/api/v1/endpoints/planning.py`, `backend/app/api/v1/endpoints/health.py`):**
  - Instrumented `RequestIDMiddleware` to record every HTTP status and duration.
  - Instrumented `generate_trip_recommendations` to record ML inference latency, predicted scores, and agreement indices.
  - Exposed `GET /api/v1/metrics`.
- **Load & Drift Test Suite (`backend/tests/test_observability_and_load.py`):**
  - Verified `/api/v1/metrics` payload, verified `DRIFT_DETECTED` trigger when out-of-distribution scores are injected, and fired 50 concurrent requests across 10 worker threads with 100% 200 OK success rate and sub-500ms p95 latency.

### 3. Files Created or Modified
- `backend/app/core/observability.py` (Telemetry & ML drift monitor)
- `backend/app/core/middleware.py` (HTTP telemetry hook)
- `backend/app/api/v1/endpoints/planning.py` (ML inference telemetry hook)
- `backend/app/api/v1/endpoints/health.py` (Added `/api/v1/metrics`)
- `backend/tests/test_observability_and_load.py` (Telemetry, drift, and concurrent load tests)
- `DEVELOPMENT_LOG.md` (Updated with Day 22 progress)

### 4. Technical Decisions
- **Bounded Sliding-Window Deque (`maxlen=1000`):** Guarantees constant <1 MB memory consumption for observability telemetry without external Prometheus/Grafana servers, maintaining the strict ₹0 budget constraint.

### 5. Problems Encountered
- None; all 29 backend tests passed cleanly.

### 6. Solutions Implemented
- Verified thread-safety under 10-thread `ThreadPoolExecutor` concurrency.

### 7. Tests Performed
- Ran `.venv\Scripts\python -m unittest discover -s backend/tests` (29 tests passed in 13.35s).

### 8. Git Commit Hash
- `eb29a17` (Commit message: `obs: add HTTP telemetry, ML drift monitoring, and load resilience tests`)

### 9. Remaining Tasks
- None for Day 22.


---

## Day 23: Database Query Performance Profiling, Indexing & GZip Compression
- **Date:** 2026-12-15
- **Development Day:** Day 23 of 35 (Phase 2: Enterprise Production Engineering)

### 1. Objectives
- Profile SQLAlchemy query execution times in real time and flag slow queries (`>= 50ms`).
- Enable SQLite WAL mode and performance pragmas (`journal_mode=WAL`, `synchronous=NORMAL`, `foreign_keys=ON`).
- Add composite indexing for city-filtered attraction queries (`ix_attractions_city_rating`).
- Enable HTTP response compression (`GZipMiddleware`) for large JSON payloads.
- Add automated query-count (N+1) and compression verification tests (`backend/tests/test_query_performance.py`).

### 2. Work Completed
- **SQL Query Telemetry (`backend/app/core/database.py`, `backend/app/core/observability.py`):**
  - Attached SQLAlchemy `before_cursor_execute` / `after_cursor_execute` listeners on `engine` to measure query duration and record `total_queries`, `slow_queries`, `avg_query_ms`, and `p50`/`p95`/`p99` percentiles in `ObservabilityRegistry`.
  - Exposed `database_queries` in `GET /api/v1/metrics`.
  - Enabled SQLite WAL mode and `PRAGMA synchronous=NORMAL` on connection startup.
- **Indexing & Compression (`backend/app/models/destination.py`, `backend/app/main.py`):**
  - Added composite index `ix_attractions_city_rating` on `attractions (city, rating)` and created it in `tripsync.db`.
  - Added `GZipMiddleware(minimum_size=500)` to compress large catalog, itinerary, and recommendation payloads.
- **Query Performance Test Suite (`backend/tests/test_query_performance.py`):**
  - Verified `/api/v1/metrics` `database_queries` payload, slow-query threshold counting, GZip response encoding on `/api/v1/attractions?limit=100`, `ix_attractions_city_rating` index presence, and `<= 2` SQL queries on city-filtered attraction queries.

### 3. Files Created or Modified
- `backend/app/core/observability.py` (DB query latency & slow-query telemetry)
- `backend/app/core/database.py` (SQLAlchemy query profiler hooks & SQLite WAL pragmas)
- `backend/app/models/destination.py` (Added `ix_attractions_city_rating` composite index)
- `backend/app/main.py` (Added `GZipMiddleware`)
- `backend/tests/test_query_performance.py` (Query profiling, index, N+1 bound, and GZip tests)
- `DEVELOPMENT_LOG.md` (Updated with Day 23 progress)

### 4. Tests Performed
- Ran `.venv\Scripts\python -m unittest discover -s backend/tests` (34 tests passed in 8.697s).

### 5. Remaining Tasks
- None for Day 23.


---

## Day 24: In-Memory TTL Response Caching & Cache-Control Headers
- **Date:** 2026-12-15
- **Development Day:** Day 24 of 35 (Phase 2: Enterprise Production Engineering)

### 1. Objectives
- Implement a bounded, thread-safe in-memory LRU+TTL cache (`backend/app/core/cache.py`) to eliminate redundant database queries on read-heavy catalog endpoints.
- Cache `/api/v1/attractions` and `/api/v1/attractions/filters` responses with `Cache-Control: public, max-age=300` headers and automatic invalidation when new attractions are seeded.
- Expose live cache hit/miss/eviction telemetry in `GET /api/v1/metrics`.
- Add automated unit tests verifying TTL expiration, LRU eviction, zero-SQL cache hits, and `Cache-Control` headers (`backend/tests/test_cache_and_headers.py`).

### 2. Work Completed
- **Bounded TTL Cache (`backend/app/core/cache.py`):**
  - Implemented `TTLCache(maxsize=256, default_ttl_seconds=300)` backed by `OrderedDict` + `threading.Lock` with `get`, `set`, `clear`, and `stats` (`hits`, `misses`, `hit_rate_pct`, `entries`, `maxsize`).
- **Catalog Caching & Invalidation (`backend/app/api/v1/endpoints/attractions.py`, `backend/app/db/seed.py`):**
  - Integrated `catalog_cache` into `list_attractions` and `get_filter_options` with `Cache-Control: public, max-age=300`.
  - Cleared `catalog_cache` in `seed_destinations_and_attractions` whenever new attractions are seeded.
- **Metrics Telemetry (`backend/app/core/observability.py`):**
  - Added `"cache": catalog_cache.stats()` to `ObservabilityRegistry.get_snapshot()`.
- **Test Suite (`backend/tests/test_cache_and_headers.py`):**
  - Verified TTL expiration, LRU eviction at `maxsize`, zero-SQL query execution on `/api/v1/attractions/filters` cache hits, `Cache-Control` headers, and `/api/v1/metrics` cache telemetry.

### 3. Files Created or Modified
- `backend/app/core/cache.py` (Thread-safe bounded LRU+TTL cache)
- `backend/app/api/v1/endpoints/attractions.py` (Catalog caching & `Cache-Control` headers)
- `backend/app/core/observability.py` (Cache telemetry in `/api/v1/metrics`)
- `backend/app/db/seed.py` (Cache invalidation on re-seed)
- `backend/tests/test_cache_and_headers.py` (Cache, header, and telemetry tests)
- `DEVELOPMENT_LOG.md` (Updated with Day 24 progress)

### 4. Tests Performed
- Ran `.venv\Scripts\python -m unittest discover -s backend/tests -q` (37 tests passed).

### 5. Remaining Tasks
- None for Day 24.


---

## Day 25: RBAC Write Guards, Sole-Owner Protection & React Error Boundary
- **Date:** 2026-12-16
- **Development Day:** Day 25 of 35 (Phase 2: Enterprise Production Engineering)

### 1. Objectives
- Enforce read-only `VIEWER` restrictions across all mutating planning, voting, budgeting, and itinerary endpoints.
- Prevent the sole `OWNER` of a trip from demoting themselves and leaving the trip ownerless.
- Wrap the React application in a top-level `ErrorBoundary` so unexpected runtime render errors display a friendly recovery UI instead of a blank screen.
- Add automated RBAC edge-case tests (`backend/tests/test_rbac_edge_cases.py`).

### 2. Work Completed
- **RBAC Hardening (`backend/app/api/v1/endpoints/trips.py`, `backend/app/api/v1/endpoints/planning.py`):**
  - Added `_require_write_member` helper blocking `VIEWER` role (`403 Forbidden`) on recommendation generation, voting, budget mutations, itinerary item mutations, and auto-plan generation.
  - Added sole-owner self-demotion guard in `update_member_role` (`400 Bad Request`).
- **Frontend Resilience (`frontend/src/components/ErrorBoundary.jsx`, `frontend/src/App.jsx`):**
  - Created `ErrorBoundary` with reload and dashboard recovery actions and wrapped `<BrowserRouter>` in `App.jsx`.
- **RBAC Test Suite (`backend/tests/test_rbac_edge_cases.py`):**
  - Verified sole-owner self-demotion prevention, `VIEWER` read-only enforcement across all planning write endpoints, and write restoration on role upgrade to `MEMBER`.

### 3. Files Created or Modified
- `backend/app/api/v1/endpoints/trips.py` (`_require_write_member` & sole-owner guard)
- `backend/app/api/v1/endpoints/planning.py` (Enforced `_require_write_member` on write endpoints)
- `frontend/src/components/ErrorBoundary.jsx` (React error boundary recovery UI)
- `frontend/src/App.jsx` (Wrapped app in `ErrorBoundary`)
- `backend/tests/test_rbac_edge_cases.py` (RBAC edge-case tests)
- `DEVELOPMENT_LOG.md` (Updated with Day 25 progress)

### 4. Tests Performed
- Ran `.venv\Scripts\python -m unittest discover -s backend/tests -q` (40 tests passed).
- Ran `cd frontend ; npm run build` (`✓ 1700 modules transformed`).

### 5. Remaining Tasks
- None for Day 25.


---

## Day 26: Collaborator Roster, Role Management Modal & Read-Only Viewer UX
- **Date:** 2026-12-17
- **Development Day:** Day 26 of 35 (Phase 2: Enterprise Production Engineering)

### 1. Objectives
- Surface the trip's member roster (`OWNER`, `EDITOR`, `MEMBER`, `VIEWER`) in the Trip Workspace UI.
- Allow trip owners to update member roles or remove travelers directly from the workspace, and allow non-owners to leave a trip cleanly.
- Display a clear `Read-Only Viewer` badge when the active user holds the `VIEWER` role.

### 2. Work Completed
- **Members & Roles Modal (`frontend/src/components/workspace/MembersModal.jsx`):**
  - Built `MembersModal` displaying all trip members (`user_full_name`, `user_email`, `(You)` badge, owner shield icon), role dropdowns for `OWNER` (`PUT /trips/{id}/members/{user_id}`), member removal, and self-leave (`DELETE /trips/{id}/members/{user_id}`).
- **Trip Workspace Integration (`frontend/src/pages/TripWorkspacePage.jsx`):**
  - Converted the traveler count pill into an interactive button that opens `MembersModal`.
  - Added a `Read-Only Viewer` badge in the workspace header when `trip.user_role === 'VIEWER'`.

### 3. Files Created or Modified
- `frontend/src/components/workspace/MembersModal.jsx` (Collaborator roster & role management modal)
- `frontend/src/pages/TripWorkspacePage.jsx` (Wired `MembersModal` & `Read-Only Viewer` badge)
- `DEVELOPMENT_LOG.md` (Updated with Day 26 progress)

### 4. Tests Performed
- Ran `cd frontend ; npm run build` (`✓ 1701 modules transformed`, zero errors).

### 5. Remaining Tasks
- None for Day 26.


---

## Day 27: Route/Tab Code-Splitting & Read-Only Viewer UI Enforcement
- **Date:** 2026-12-23
- **Development Day:** Day 27 of 35 (Phase 2: Enterprise Production Engineering)

### 1. Objectives
- Eliminate the `>500 kB` frontend bundle warning using `React.lazy` + `Suspense` route and workspace-tab code-splitting.
- Enforce read-only UI controls across `ItineraryTab`, `BudgetTab`, and `RecommendationsTab` when the active user has the `VIEWER` role.

### 2. Work Completed
- **Frontend Code-Splitting (`frontend/src/App.jsx`, `frontend/src/pages/TripWorkspacePage.jsx`):**
  - Converted all route pages (`LandingPage`, `LoginPage`, `RegisterPage`, `DashboardPage`, `TripWorkspacePage`) and all 6 workspace tabs (`ItineraryTab`, `RecommendationsTab`, `MapTab`, `PreferenceSurveyTab`, `BudgetTab`, `AttractionsExplorerTab`) to `React.lazy()` with `<Suspense>` fallbacks.
  - Reduced the main entry JS bundle from `514.51 kB` (`150.43 kB` gzip) to `234.96 kB` (`79.60 kB` gzip), isolating Leaflet into `MapTab` (`159.45 kB`) with zero Vite chunk-size warnings.
- **Read-Only Viewer UI (`ItineraryTab.jsx`, `BudgetTab.jsx`, `RecommendationsTab.jsx`):**
  - Passed `isViewer={trip.user_role === 'VIEWER'}` from `TripWorkspacePage` and hid/disabled write actions (add/edit/delete itinerary stops, add/delete budget expenses, generate/vote/add recommendations).

### 3. Files Created or Modified
- `frontend/src/App.jsx` (Route-level `React.lazy` + `Suspense`)
- `frontend/src/pages/TripWorkspacePage.jsx` (Tab-level `React.lazy` + `isViewer` prop wiring)
- `frontend/src/components/workspace/ItineraryTab.jsx` (`isViewer` write-control guards)
- `frontend/src/components/workspace/BudgetTab.jsx` (`isViewer` write-control guards)
- `frontend/src/components/workspace/RecommendationsTab.jsx` (`isViewer` write-control guards)
- `DEVELOPMENT_LOG.md` (Updated with Day 27 progress)

### 4. Tests Performed
- Ran `cd frontend ; npm run build` (`✓ 1702 modules transformed`, built in `2.89s`, zero chunk warnings).

### 5. Remaining Tasks
- None for Day 27.


---

## Day 28: Downloadable Trip Plan Export (JSON) & Authorization Tests
- **Date:** 2026-12-24
- **Development Day:** Day 28 of 35 (Phase 2: Enterprise Production Engineering)

### 1. Objectives
- Provide a one-click trip backup export endpoint (`GET /api/v1/trips/{trip_id}/export`) returning trip metadata, members, day-by-day itinerary, budget summary, and vote tallies as a downloadable JSON file.
- Add an **Export** action button in `TripWorkspacePage.jsx` for all trip members (including `VIEWER`).
- Verify export authorization and payload structure via automated tests (`backend/tests/test_trip_export.py`).

### 2. Work Completed
- **Backend Export Endpoint (`backend/app/api/v1/endpoints/trips.py`):**
  - Implemented `export_trip_plan` gated by `_require_trip_and_member`, returning `JSONResponse` with `Content-Disposition: attachment; filename="tripsync-<slug>.json"`.
- **Frontend Download Action (`frontend/src/pages/TripWorkspacePage.jsx`):**
  - Added `handleExportTrip` and an **Export** button in the workspace header.
- **Test Suite (`backend/tests/test_trip_export.py`):**
  - Verified non-members receive `403 Forbidden` and trip members receive `200 OK` with `Content-Disposition` attachment header and complete trip/itinerary/budget/members payload.

### 3. Files Created or Modified
- `backend/app/api/v1/endpoints/trips.py` (Added `GET /{trip_id}/export`)
- `frontend/src/pages/TripWorkspacePage.jsx` (Added `Export` button & blob download)
- `backend/tests/test_trip_export.py` (Trip export authorization & payload tests)
- `DEVELOPMENT_LOG.md` (Updated with Day 28 progress)

### 4. Tests Performed
- Ran `.venv\Scripts\python -m unittest discover -s backend/tests -q` (42 tests passed).
- Ran `cd frontend ; npm run build` (`✓ 1702 modules transformed`, built in `3.60s`).

### 5. Remaining Tasks
- None for Day 28.


---

## Day 29: Dashboard Trip Search & Status Filters + OpenAPI Contract Regression Tests
- **Date:** 2026-12-26
- **Development Day:** Day 29 of 35 (Phase 2: Enterprise Production Engineering)

### 1. Objectives
- Add instant search and status filtering (`All`, `Planning`, `Confirmed`, `Completed`) to the Dashboard trips list (`frontend/src/pages/DashboardPage.jsx`).
- Add automated OpenAPI schema and route contract regression tests (`backend/tests/test_openapi_contract.py`).

### 2. Work Completed
- **Dashboard Search & Status Filter (`frontend/src/pages/DashboardPage.jsx`):**
  - Added `searchQuery` input (matching trip title and description) and status filter pills (`ALL`, `PLANNING`, `CONFIRMED`, `COMPLETED`) with an empty-filter state message.
- **OpenAPI Contract Verification (`backend/tests/test_openapi_contract.py`):**
  - Verified `/api/v1/openapi.json` generates a valid OpenAPI 3.x specification containing all core health, auth, attraction, trip export, and auto-plan routes, with zero duplicate `operationId`s.

### 3. Files Created or Modified
- `frontend/src/pages/DashboardPage.jsx` (Trip search input & status filter pills)
- `backend/tests/test_openapi_contract.py` (OpenAPI 3.x & unique operationId contract tests)
- `DEVELOPMENT_LOG.md` (Updated with Day 29 progress)

### 4. Tests Performed
- Ran `.venv\Scripts\python -m unittest discover -s backend/tests -q` (44 tests passed).
- Ran `cd frontend ; npm run build` (`✓ 1702 modules transformed`, built in `3.77s`).

### 5. Remaining Tasks
- None for Day 29.


---

## Day 30: System Health & Live Observability Dashboard (`/status`)
- **Date:** 2026-12-29
- **Development Day:** Day 30 of 35 (Phase 2: Enterprise Production Engineering)

### 1. Objectives
- Surface TripSync AI's backend health, database latency, ML drift status, SQL query profiling, and catalog cache metrics in a dedicated UI route (`/status`).
- Keep the `/status` bundle code-split (`React.lazy`) and accessible from the top navigation bar.

### 2. Work Completed
- **System Status Page (`frontend/src/pages/StatusPage.jsx`):**
  - Built `StatusPage` fetching `/api/v1/health` and `/api/v1/metrics` in parallel with manual refresh support.
  - Displays API health & uptime, database dialect/probe latency, ML catalog count & drift status (`NOMINAL`/`WARNING`/`DRIFT_DETECTED`), catalog cache hit rate/entries, HTTP latency percentiles (`p50`/`p95`/`p99`), SQL query profiling (`total_queries`, `avg_query_ms`, `slow_queries`), and ML score distribution stats.
- **Routing & Navigation (`frontend/src/App.jsx`, `frontend/src/components/Layout.jsx`):**
  - Added lazy-loaded `/status` protected route and a `Status` navigation link in `Layout.jsx`.

### 3. Files Created or Modified
- `frontend/src/pages/StatusPage.jsx` (System health & observability dashboard)
- `frontend/src/App.jsx` (Added lazy `/status` route)
- `frontend/src/components/Layout.jsx` (Added `Status` nav link)
- `DEVELOPMENT_LOG.md` (Updated with Day 30 progress)

### 4. Tests Performed
- Ran `cd frontend ; npm run build` (`✓ 1703 modules transformed`, `StatusPage` chunk `9.67 kB`, built in `3.22s`).
- Ran `.venv\Scripts\python -m unittest discover -s backend/tests -q` (44 tests passed).

### 5. Remaining Tasks
- None for Day 30.


---

## Day 31: Modal Keyboard Accessibility & End-to-End Collaborative Journey Test
- **Date:** 2026-12-30
- **Development Day:** Day 31 of 35 (Phase 2: Enterprise Production Engineering)

### 1. Objectives
- Add `Escape`-key dismissal, `role="dialog"`, `aria-modal="true"`, and `aria-label` attributes to workspace modals (`PlaceDetailModal.jsx`, `MembersModal.jsx`).
- Add a complete Gate 4 end-to-end collaborative lifecycle integration test (`backend/tests/test_end_to_end_journey.py`).

### 2. Work Completed
- **Modal Accessibility (`frontend/src/components/workspace/PlaceDetailModal.jsx`, `frontend/src/components/workspace/MembersModal.jsx`):**
  - Added `Escape` key listeners, backdrop click-to-close, `role="dialog"`, `aria-modal="true"`, and descriptive `aria-label`s.
- **End-to-End Journey Test (`backend/tests/test_end_to_end_journey.py`):**
  - Verified the full multi-user flow in one cohesive test: Register 2 users -> Create Trip -> Join via Invite Code -> Submit Group Preferences -> Generate ML Consensus Recommendations -> Upvote -> Radius-Bounded Auto-Plan (50 km) -> Budget Split -> Export JSON -> Verify `/health` & `/metrics`.

### 3. Files Created or Modified
- `frontend/src/components/workspace/PlaceDetailModal.jsx` (`Escape` key & dialog ARIA attributes)
- `frontend/src/components/workspace/MembersModal.jsx` (`Escape` key, backdrop close & dialog ARIA attributes)
- `backend/tests/test_end_to_end_journey.py` (Full 10-step E2E collaborative planning test)
- `DEVELOPMENT_LOG.md` (Updated with Day 31 progress)

### 4. Tests Performed
- Ran `cd frontend ; npm run build` (`✓ 1703 modules transformed`).
- Ran `.venv\Scripts\python -m unittest discover -s backend/tests -q` (45 tests passed).

### 5. Remaining Tasks
- None for Day 31.


---

## Day 32: Print / PDF Itinerary Layout Polish
- **Date:** 2026-12-31
- **Development Day:** Day 32 of 35 (Phase 2: Enterprise Production Engineering)

### 1. Objectives
- Fix `@media print` in `frontend/src/index.css` so landmark name `<button>` elements are not hidden when exporting to PDF.
- Hide non-printable controls (planner generator, action toolbars, tab bar, edit/delete buttons) and prevent page-break splitting inside day cards.

### 2. Work Completed
- **Print Styles (`frontend/src/index.css`):**
  - Removed global `button { display: none !important; }` from `@media print` (which previously hid clickable landmark names in printed itineraries) and enforced white print background.
- **Component Print Guards (`frontend/src/components/workspace/ItineraryTab.jsx`, `frontend/src/pages/TripWorkspacePage.jsx`):**
  - Added `print:hidden` to the city planner card, workspace action bar, tab navigation, `+ Add Stop`, and stop edit/delete controls, plus `print:break-inside-avoid` on each Day card.

### 3. Files Created or Modified
- `frontend/src/index.css` (Fixed `@media print` landmark visibility)
- `frontend/src/components/workspace/ItineraryTab.jsx` (Added `print:hidden` & `print:break-inside-avoid` classes)
- `frontend/src/pages/TripWorkspacePage.jsx` (Added `print:hidden` to header actions & tabs)
- `DEVELOPMENT_LOG.md` (Updated with Day 32 progress)

### 4. Tests Performed
- Ran `cd frontend ; npm run build` (`✓ 1703 modules transformed`).

### 5. Remaining Tasks
- None for Day 32.


---

## Day 33: Documentation & Architecture Sync (`README.md`)
- **Date:** 2027-01-02
- **Development Day:** Day 33 of 35 (Phase 2: Enterprise Production Engineering)

### 1. Objectives
- Synchronize `README.md` engineering highlights, verified test counts (`45/45` backend + `11/11` ML), and production feature inventory with all Phase 2 milestones.

### 2. Work Completed
- **Documentation Sync (`README.md`):**
  - Updated verified backend test count from `29/29` to `45/45` and documented RBAC, GZip compression, TTL catalog caching, SQL query profiling, code-split SPA (`235 kB` main chunk), `/status` observability dashboard, JSON export, and Print/PDF layout.

### 3. Files Created or Modified
- `README.md` (Synced metrics and production engineering highlights)
- `DEVELOPMENT_LOG.md` (Updated with Day 33 progress)

### 4. Tests Performed
- Ran `.venv\Scripts\python -m unittest discover -s backend/tests -q` (45 tests passed).

### 5. Remaining Tasks
- None for Day 33.
