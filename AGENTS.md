# AGENTS.md — Personalized Blood Pressure Control for Remote Patient Monitoring

## 1. Project Overview
This project is a **100% software-based, modular clinical decision-support & research prototype** for remote blood pressure (BP) monitoring.
It transforms home BP readings, symptoms, medication adherence records, and timestamps into interpretable clinical insights using:
1. **Input Validation & Quality Flagging** (missing/noisy/out-of-range readings flagged explicitly, never silently ignored).
2. **Rolling Trend Analysis** (rolling averages, slopes, variability, adherence context).
3. **Clinician-Configured Alert Rules + ML Risk Model** (`scikit-learn` + `SHAP` explainability).
4. **Output Generation** (BP trends, review alerts with supporting evidence, personalized monitoring schedule).
5. **Evaluation & Baseline Comparison** (alert sensitivity, calibration, comparison against periodic clinic/manual baseline).
6. **Traceability & Reproducibility** (logging input origin, processing version, rule/config changes, and assumptions).

> **Disclaimer:** Intended for research and clinical decision support only — not independent diagnosis or treatment.

---

## 2. Tech Stack
- **Frontend:** React (Vite + TypeScript/JavaScript, Chart.js or Recharts for BP trends & SHAP visualizations)
- **Backend:** Python 3.10+, Flask (REST API + CORS)
- **Database:** SQLite (`sqlite3` / SQLAlchemy)
- **Data & ML:** `pandas`, `numpy`, `scikit-learn`, `shap`, `joblib`

---

## 3. Target Repository Structure
```text
BP_Monitoring/
├── AGENTS.md                   # Project specification & agent instructions
├── backend/
│   ├── app.py                  # Flask application entrypoint & API routes
│   ├── config.py               # App & processing version configuration
│   ├── requirements.txt        # Python dependencies
│   ├── db/
│   │   ├── schema.sql          # SQLite schema
│   │   └── database.py         # SQLite connection & initialization helpers
│   ├── pipeline/
│   │   ├── validator.py        # Step 2: Input validation & quality flagging
│   │   ├── features.py         # Step 2: Rolling trend & adherence feature encoding
│   │   ├── rules_engine.py     # Step 3: Clinician-configured alert rules
│   │   ├── risk_model.py       # Step 3: Scikit-learn risk model + SHAP explainability
│   │   ├── scheduler.py        # Step 4: Personalized monitoring schedule generator
│   │   └── evaluator.py        # Step 5: Alert sensitivity, calibration & baseline comparison
│   ├── data/
│   │   └── generate_sample.py  # Synthetic de-identified patient dataset generator
│   └── tests/                  # Pytest unit & integration tests
└── frontend/
    ├── package.json
    ├── index.html
    └── src/
        ├── api/                # Flask API client
        ├── components/         # Reusable charts, alert cards, SHAP evidence views
        └── pages/              # Dashboard, Input/Upload, Clinician Config, Evaluation
```

---

## 4. Core Functional Modules (6-Step Architecture)
1. **Input Data (`POST /api/readings`, `POST /api/upload-csv`):**
   - Fields: `patient_id`, `timestamp`, `systolic`, `diastolic`, `heart_rate` (optional), `symptoms`, `medication_taken`, `source` (e.g., `home_manual`, `csv_import`).
2. **Preparation (`validator.py`, `features.py`):**
   - Validate physiological bounds & missing fields; attach `quality_flag` (`valid`, `incomplete`, `outlier`).
   - Compute rolling 7-day / 14-day mean, std, trend slope, and medication adherence rate.
3. **Core Processing (`rules_engine.py`, `risk_model.py`):**
   - Apply clinician-configured thresholds (stored in SQLite with version/audit trail).
   - Predict patient risk tier (`low`, `moderate`, `high`) using `scikit-learn` and compute `SHAP` feature contributions as supporting evidence.
4. **Output Generation (`scheduler.py`):**
   - Generate review alerts (combining rule triggers + ML risk), BP trend series, and a personalized monitoring schedule (e.g., twice daily, daily, 3x/week, weekly).
5. **Evaluation (`evaluator.py`):**
   - Compare proposed pipeline vs. periodic clinic/manual baseline using alert sensitivity, calibration metrics, and error/exception review logs.
6. **Presentation (React UI):**
   - **Patient Dashboard:** BP trend chart, active alerts + SHAP evidence, personalized monitoring schedule, input quality flags.
   - **Data Entry / CSV Upload:** Add home readings or bulk import de-identified records.
   - **Clinician Config & Audit:** Edit alert thresholds, inspect processing version & config change logs.
   - **Evaluation View:** Baseline vs. proposed metrics and calibration summary.

---

## 5. Development & Coding Guidelines
- Keep backend modules cleanly separated (validation, features, rules, ML/SHAP, scheduler, evaluator) so each component can be tested and refined independently.
- Never silently drop invalid or incomplete readings — always record and surface `quality_flag` and assumptions.
- Log processing version and config snapshots on every evaluation/alert run for reproducibility.
- Run backend tests (`pytest`) and frontend build/lint checks after changes.
