"""Unit and integration tests for the BP Monitoring 6-step pipeline and Flask API."""

import os
import tempfile
import pytest

from app import create_app
from config import DEFAULT_ALERT_RULES
from pipeline.features import compute_patient_features
from pipeline.risk_model import predict_risk_with_shap
from pipeline.rules_engine import evaluate_rules
from pipeline.scheduler import generate_monitoring_schedule
from pipeline.validator import validate_reading


def test_validator_flags_incomplete_and_outlier():
    valid = validate_reading({
        "patient_id": "PT-1",
        "timestamp": "2026-12-01T08:00:00Z",
        "systolic": 124,
        "diastolic": 80,
        "medication_taken": 1,
    })
    assert valid["quality_flag"] == "valid"

    incomplete = validate_reading({
        "patient_id": "PT-1",
        "systolic": None,
        "diastolic": 80,
    })
    assert incomplete["quality_flag"] == "incomplete"

    outlier = validate_reading({
        "patient_id": "PT-1",
        "systolic": 290,
        "diastolic": 85,
    })
    assert outlier["quality_flag"] == "outlier"


def test_features_rules_ml_shap_and_schedule():
    readings = [
        {
            "id": i,
            "patient_id": "PT-X",
            "timestamp": f"2026-12-{i:02d}T08:00:00Z",
            "systolic": 135 + i * 2,
            "diastolic": 85 + i,
            "heart_rate": 76,
            "symptoms": "dizziness" if i > 4 else "",
            "medication_taken": 0 if i % 2 == 0 else 1,
            "quality_flag": "valid",
        }
        for i in range(1, 8)
    ]
    features = compute_patient_features(readings)
    assert features["valid_readings"] == 7
    assert features["sbp_slope_per_day"] > 0

    rule_res = evaluate_rules(features, {**DEFAULT_ALERT_RULES, "version": 1})
    assert len(rule_res["triggers"]) >= 1

    ml_res = predict_risk_with_shap(features)
    assert ml_res["risk_tier"] in {"low", "moderate", "high"}
    assert len(ml_res["shap_contributions"]) == 6

    sched = generate_monitoring_schedule(features, rule_res, ml_res)
    assert sched["cadence_per_week"] >= 3


def test_api_auth_and_dashboard():
    fd, db_path = tempfile.mkstemp(suffix=".db")
    os.close(fd)
    try:
        app = create_app(db_path=db_path, seed=True)
        client = app.test_client()

        # Unauthenticated request rejected
        assert client.get("/api/patients").status_code == 401

        # Login with seeded clinician credentials
        resp = client.post("/api/auth/login", json={
            "email": "clinician@bpcontrol.org",
            "password": "ClinicalBP#2026",
        })
        assert resp.status_code == 200
        token = resp.get_json()["token"]
        headers = {"Authorization": f"Bearer {token}"}

        pts = client.get("/api/patients", headers=headers)
        assert pts.status_code == 200
        assert len(pts.get_json()["patients"]) == 3

        dash = client.get("/api/patients/PT-103/dashboard", headers=headers)
        assert dash.status_code == 200
        body = dash.get_json()
        assert "ml_risk" in body and "shap_contributions" in body["ml_risk"]
        assert "schedule" in body
    finally:
        if os.path.exists(db_path):
            os.remove(db_path)
