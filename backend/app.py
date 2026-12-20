"""Flask REST API for Personalized Blood Pressure Control for Remote Patient Monitoring."""

import csv
import io
import json
from functools import wraps
from typing import Any

from flask import Flask, g, jsonify, request
from flask_cors import CORS
from itsdangerous import BadSignature, SignatureExpired, URLSafeTimedSerializer
from werkzeug.security import check_password_hash, generate_password_hash

from config import PROCESSING_VERSION, SECRET_KEY
from data.generate_sample import seed_sample_patients
from db.database import get_connection, get_latest_alert_rules, init_db, utc_now_iso
from pipeline.evaluator import run_evaluation
from pipeline.features import compute_patient_features
from pipeline.risk_model import load_or_train_model, predict_risk_with_shap
from pipeline.rules_engine import evaluate_rules
from pipeline.scheduler import generate_monitoring_schedule
from pipeline.validator import validate_reading


def create_app(db_path: str | None = None, seed: bool = True) -> Flask:
    app = Flask(__name__)
    app.config["SECRET_KEY"] = SECRET_KEY
    app.config["DB_PATH"] = db_path
    CORS(app, resources={r"/api/*": {"origins": "*"}})

    serializer = URLSafeTimedSerializer(app.config["SECRET_KEY"])

    init_db(db_path)
    if seed:
        seed_sample_patients(db_path)
    load_or_train_model()

    def make_token(user_row: Any) -> str:
        return serializer.dumps({
            "id": user_row["id"],
            "email": user_row["email"],
            "full_name": user_row["full_name"],
            "role": user_row["role"],
        })

    def auth_required(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            auth_header = request.headers.get("Authorization", "")
            if not auth_header.startswith("Bearer "):
                return jsonify({"error": "Authentication required"}), 401
            token = auth_header.split(" ", 1)[1].strip()
            try:
                user_data = serializer.loads(token, max_age=86400 * 7)
            except (BadSignature, SignatureExpired):
                return jsonify({"error": "Invalid or expired session token"}), 401
            g.current_user = user_data
            return fn(*args, **kwargs)

        return wrapper

    @app.get("/api/health")
    def health():
        return jsonify({
            "status": "ok",
            "processing_version": PROCESSING_VERSION,
            "disclaimer": "For research and clinical decision support only — not independent diagnosis or treatment.",
        })

    # -------------------- Authentication --------------------
    @app.post("/api/auth/login")
    def login():
        data = request.get_json(silent=True) or {}
        email = str(data.get("email") or "").strip().lower()
        password = str(data.get("password") or "")
        if not email or not password:
            return jsonify({"error": "Email and password are required"}), 400

        conn = get_connection(app.config["DB_PATH"])
        try:
            user = conn.execute("SELECT * FROM users WHERE lower(email) = ?", (email,)).fetchone()
            if not user or not check_password_hash(user["password_hash"], password):
                return jsonify({"error": "Invalid email or password"}), 401

            return jsonify({
                "token": make_token(user),
                "user": {
                    "id": user["id"],
                    "email": user["email"],
                    "full_name": user["full_name"],
                    "role": user["role"],
                },
            })
        finally:
            conn.close()

    @app.post("/api/auth/register")
    def register():
        data = request.get_json(silent=True) or {}
        email = str(data.get("email") or "").strip().lower()
        full_name = str(data.get("full_name") or "").strip()
        password = str(data.get("password") or "")
        role = str(data.get("role") or "clinician").strip()
        if role not in {"clinician", "researcher"}:
            role = "clinician"

        if not email or not full_name or len(password) < 6:
            return jsonify({"error": "Valid email, full name, and password (6+ chars) required"}), 400

        conn = get_connection(app.config["DB_PATH"])
        try:
            existing = conn.execute("SELECT id FROM users WHERE lower(email) = ?", (email,)).fetchone()
            if existing:
                return jsonify({"error": "An account with this email already exists"}), 409

            cur = conn.execute(
                """
                INSERT INTO users (email, full_name, role, password_hash, created_at)
                VALUES (?, ?, ?, ?, ?)
                """,
                (email, full_name, role, generate_password_hash(password), utc_now_iso()),
            )
            conn.commit()
            user = conn.execute("SELECT * FROM users WHERE id = ?", (cur.lastrowid,)).fetchone()
            return jsonify({
                "token": make_token(user),
                "user": {
                    "id": user["id"],
                    "email": user["email"],
                    "full_name": user["full_name"],
                    "role": user["role"],
                },
            }), 201
        finally:
            conn.close()

    @app.get("/api/auth/me")
    @auth_required
    def me():
        return jsonify({"user": g.current_user})

    # -------------------- Patients & Dashboard --------------------
    def _analyze_patient(conn, patient_id: str) -> dict[str, Any] | None:
        patient = conn.execute("SELECT * FROM patients WHERE id = ?", (patient_id,)).fetchone()
        if not patient:
            return None

        rows = conn.execute(
            "SELECT * FROM bp_readings WHERE patient_id = ? ORDER BY timestamp ASC",
            (patient_id,),
        ).fetchall()
        readings = [dict(r) for r in rows]

        rules = get_latest_alert_rules(conn)
        features = compute_patient_features(readings)
        rule_result = evaluate_rules(features, rules)
        ml_result = predict_risk_with_shap(features)
        schedule = generate_monitoring_schedule(features, rule_result, ml_result)

        # Combine rule severity & ML risk tier for overall alert status
        order = {"low": 0, "moderate": 1, "high": 2, "critical": 3}
        overall_severity = (
            rule_result["rule_severity"]
            if order[rule_result["rule_severity"]] >= order[ml_result["risk_tier"]]
            else ml_result["risk_tier"]
        )

        return {
            "patient": dict(patient),
            "features": features,
            "rules_evaluation": rule_result,
            "ml_risk": ml_result,
            "overall_severity": overall_severity,
            "schedule": schedule,
            "readings": list(reversed(readings[-50:])),  # Most recent 50 with quality_flag
            "traceability": {
                "processing_version": PROCESSING_VERSION,
                "rule_version": rules["version"],
                "evaluated_at": utc_now_iso(),
            },
        }

    @app.get("/api/patients")
    @auth_required
    def list_patients():
        conn = get_connection(app.config["DB_PATH"])
        try:
            patients = conn.execute("SELECT * FROM patients ORDER BY id ASC").fetchall()
            rules = get_latest_alert_rules(conn)
            summaries = []
            for p in patients:
                rows = conn.execute(
                    "SELECT * FROM bp_readings WHERE patient_id = ? ORDER BY timestamp ASC",
                    (p["id"],),
                ).fetchall()
                readings = [dict(r) for r in rows]
                features = compute_patient_features(readings)
                rule_res = evaluate_rules(features, rules)
                ml_res = predict_risk_with_shap(features)
                summaries.append({
                    **dict(p),
                    "latest_systolic": features["latest_systolic"],
                    "latest_diastolic": features["latest_diastolic"],
                    "rolling_7d_sbp_mean": features["rolling_7d_sbp_mean"],
                    "adherence_rate": features["adherence_rate"],
                    "risk_tier": ml_res["risk_tier"],
                    "rule_severity": rule_res["rule_severity"],
                    "active_triggers": len(rule_res["triggers"]),
                    "total_readings": features["total_readings"],
                    "quality_issues": features["incomplete_readings"] + features["outlier_readings"],
                })
            return jsonify({"patients": summaries})
        finally:
            conn.close()

    @app.post("/api/patients")
    @auth_required
    def create_patient():
        data = request.get_json(silent=True) or {}
        pid = str(data.get("id") or "").strip().upper()
        display_code = str(data.get("display_code") or pid).strip()
        if not pid:
            return jsonify({"error": "patient id is required"}), 400

        conn = get_connection(app.config["DB_PATH"])
        try:
            existing = conn.execute("SELECT id FROM patients WHERE id = ?", (pid,)).fetchone()
            if existing:
                return jsonify({"error": f"Patient {pid} already exists"}), 409
            conn.execute(
                """
                INSERT INTO patients (id, display_code, age, sex, baseline_risk_note, created_at)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (
                    pid,
                    display_code,
                    data.get("age"),
                    data.get("sex"),
                    str(data.get("baseline_risk_note") or ""),
                    utc_now_iso(),
                ),
            )
            conn.commit()
            return jsonify({"id": pid, "display_code": display_code}), 201
        finally:
            conn.close()

    @app.get("/api/patients/<patient_id>/dashboard")
    @auth_required
    def patient_dashboard(patient_id: str):
        conn = get_connection(app.config["DB_PATH"])
        try:
            analysis = _analyze_patient(conn, patient_id)
            if not analysis:
                return jsonify({"error": "Patient not found"}), 404
            return jsonify(analysis)
        finally:
            conn.close()

    # -------------------- Input Readings & CSV Upload --------------------
    def _insert_validated_reading(conn, raw: dict[str, Any]) -> dict[str, Any]:
        validated = validate_reading(raw)
        pid = validated["patient_id"]
        if pid:
            exists = conn.execute("SELECT id FROM patients WHERE id = ?", (pid,)).fetchone()
            if not exists:
                conn.execute(
                    """
                    INSERT INTO patients (id, display_code, age, sex, baseline_risk_note, created_at)
                    VALUES (?, ?, NULL, NULL, 'Auto-created on reading ingest', ?)
                    """,
                    (pid, pid, utc_now_iso()),
                )

        cur = conn.execute(
            """
            INSERT INTO bp_readings (
                patient_id, timestamp, systolic, diastolic, heart_rate,
                symptoms, medication_taken, source, quality_flag,
                quality_notes, processing_version, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                validated["patient_id"] or "UNKNOWN",
                validated["timestamp"],
                validated["systolic"],
                validated["diastolic"],
                validated["heart_rate"],
                validated["symptoms"],
                validated["medication_taken"],
                validated["source"],
                validated["quality_flag"],
                validated["quality_notes"],
                PROCESSING_VERSION,
                utc_now_iso(),
            ),
        )
        return {"id": cur.lastrowid, **validated}

    @app.post("/api/readings")
    @auth_required
    def add_reading():
        data = request.get_json(silent=True) or {}
        if not data.get("patient_id"):
            return jsonify({"error": "patient_id is required"}), 400

        conn = get_connection(app.config["DB_PATH"])
        try:
            data.setdefault("source", "home_manual")
            inserted = _insert_validated_reading(conn, data)
            conn.commit()
            return jsonify({"reading": inserted}), 201
        finally:
            conn.close()

    @app.post("/api/upload-csv")
    @auth_required
    def upload_csv():
        if "file" not in request.files:
            return jsonify({"error": "CSV file is required (field name: 'file')"}), 400

        file = request.files["file"]
        content = file.read().decode("utf-8-sig", errors="replace")
        reader = csv.DictReader(io.StringIO(content))

        counts = {"valid": 0, "incomplete": 0, "outlier": 0}
        inserted_rows = []
        conn = get_connection(app.config["DB_PATH"])
        try:
            for row in reader:
                row["source"] = row.get("source") or "csv_import"
                inserted = _insert_validated_reading(conn, row)
                counts[inserted["quality_flag"]] = counts.get(inserted["quality_flag"], 0) + 1
                inserted_rows.append(inserted)
            conn.commit()
            return jsonify({
                "total_processed": len(inserted_rows),
                "quality_counts": counts,
                "processing_version": PROCESSING_VERSION,
            }), 201
        finally:
            conn.close()

    # -------------------- Clinician Config & Audit --------------------
    @app.get("/api/config/rules")
    @auth_required
    def get_rules():
        conn = get_connection(app.config["DB_PATH"])
        try:
            rules = get_latest_alert_rules(conn)
            logs = conn.execute(
                "SELECT * FROM config_audit_log ORDER BY id DESC LIMIT 25"
            ).fetchall()
            return jsonify({
                "rules": rules,
                "audit_log": [dict(l) for l in logs],
                "processing_version": PROCESSING_VERSION,
            })
        finally:
            conn.close()

    @app.put("/api/config/rules")
    @auth_required
    def update_rules():
        data = request.get_json(silent=True) or {}
        conn = get_connection(app.config["DB_PATH"])
        try:
            current = get_latest_alert_rules(conn)
            new_version = int(current["version"]) + 1
            now = utc_now_iso()
            actor = g.current_user["email"]
            reason = str(data.get("change_reason") or "Clinician threshold update").strip()

            updated = {
                "systolic_high": float(data.get("systolic_high", current["systolic_high"])),
                "systolic_critical": float(data.get("systolic_critical", current["systolic_critical"])),
                "diastolic_high": float(data.get("diastolic_high", current["diastolic_high"])),
                "diastolic_critical": float(data.get("diastolic_critical", current["diastolic_critical"])),
                "rolling_7d_systolic_high": float(
                    data.get("rolling_7d_systolic_high", current["rolling_7d_systolic_high"])
                ),
                "rolling_slope_alert": float(
                    data.get("rolling_slope_alert", current["rolling_slope_alert"])
                ),
                "min_adherence_rate": float(
                    data.get("min_adherence_rate", current["min_adherence_rate"])
                ),
                "variability_std_high": float(
                    data.get("variability_std_high", current["variability_std_high"])
                ),
            }

            conn.execute(
                """
                INSERT INTO alert_rules (
                    version, systolic_high, systolic_critical,
                    diastolic_high, diastolic_critical,
                    rolling_7d_systolic_high, rolling_slope_alert,
                    min_adherence_rate, variability_std_high,
                    updated_by, change_reason, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    new_version,
                    updated["systolic_high"],
                    updated["systolic_critical"],
                    updated["diastolic_high"],
                    updated["diastolic_critical"],
                    updated["rolling_7d_systolic_high"],
                    updated["rolling_slope_alert"],
                    updated["min_adherence_rate"],
                    updated["variability_std_high"],
                    actor,
                    reason,
                    now,
                ),
            )
            conn.execute(
                """
                INSERT INTO config_audit_log (rule_version, changed_by, changes_json, reason, created_at)
                VALUES (?, ?, ?, ?, ?)
                """,
                (new_version, actor, json.dumps(updated), reason, now),
            )
            conn.commit()
            return jsonify({"rules": {**updated, "version": new_version}})
        finally:
            conn.close()

    # -------------------- Evaluation & Baseline Comparison --------------------
    @app.get("/api/evaluation")
    @auth_required
    def evaluation():
        conn = get_connection(app.config["DB_PATH"])
        try:
            rules = get_latest_alert_rules(conn)
            q_rows = conn.execute(
                "SELECT quality_flag, COUNT(*) AS cnt FROM bp_readings GROUP BY quality_flag"
            ).fetchall()
            quality_summary = {"valid": 0, "incomplete": 0, "outlier": 0}
            for r in q_rows:
                quality_summary[r["quality_flag"]] = int(r["cnt"])

            metrics = run_evaluation(rules, quality_summary=quality_summary)
            conn.execute(
                """
                INSERT INTO evaluation_runs (processing_version, rule_version, metrics_json, created_at)
                VALUES (?, ?, ?, ?)
                """,
                (PROCESSING_VERSION, rules["version"], json.dumps(metrics), utc_now_iso()),
            )
            conn.commit()
            return jsonify({
                "evaluation": metrics,
                "processing_version": PROCESSING_VERSION,
                "rule_version": rules["version"],
            })
        finally:
            conn.close()

    return app


app = create_app()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
