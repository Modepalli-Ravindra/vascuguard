"""Application and processing pipeline configuration."""

import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.environ.get("BP_DB_PATH", os.path.join(BASE_DIR, "db", "bp_monitoring.db"))
MODEL_PATH = os.environ.get("BP_MODEL_PATH", os.path.join(BASE_DIR, "pipeline", "risk_model.joblib"))

SECRET_KEY = os.environ.get("BP_SECRET_KEY", "dev-clinical-bp-secret-change-in-prod")
PROCESSING_VERSION = "1.0.0"

# Physiological bounds for input validation (never silently dropped; flagged as outlier)
PHYSIO_BOUNDS = {
    "systolic_min": 60,
    "systolic_max": 260,
    "diastolic_min": 35,
    "diastolic_max": 160,
    "heart_rate_min": 30,
    "heart_rate_max": 220,
}

# Default clinician-configured alert rules
DEFAULT_ALERT_RULES = {
    "systolic_high": 140.0,
    "systolic_critical": 160.0,
    "diastolic_high": 90.0,
    "diastolic_critical": 100.0,
    "rolling_7d_systolic_high": 135.0,
    "rolling_slope_alert": 1.2,       # mmHg/day upward trend
    "min_adherence_rate": 0.75,       # 75% medication adherence threshold
    "variability_std_high": 14.0,     # mmHg std dev threshold
}
