"""SQLite database connection, initialization, and seeding helpers."""

import json
import os
import sqlite3
from datetime import datetime, timezone
from werkzeug.security import generate_password_hash

from config import DB_PATH, DEFAULT_ALERT_RULES, PROCESSING_VERSION


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def get_connection(db_path: str | None = None) -> sqlite3.Connection:
    path = db_path or DB_PATH
    os.makedirs(os.path.dirname(path), exist_ok=True)
    conn = sqlite3.connect(path)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def init_db(db_path: str | None = None) -> None:
    """Create tables if needed and seed default clinician user + default alert rules."""
    schema_path = os.path.join(os.path.dirname(__file__), "schema.sql")
    with open(schema_path, "r", encoding="utf-8") as f:
        schema_sql = f.read()

    conn = get_connection(db_path)
    try:
        conn.executescript(schema_sql)

        # Seed default demo clinician account if no users exist
        cur = conn.execute("SELECT COUNT(*) AS cnt FROM users")
        if cur.fetchone()["cnt"] == 0:
            conn.execute(
                """
                INSERT INTO users (email, full_name, role, password_hash, created_at)
                VALUES (?, ?, ?, ?, ?)
                """,
                (
                    "clinician@bpcontrol.org",
                    "Dr. A. Rao (Clinician)",
                    "clinician",
                    generate_password_hash("ClinicalBP#2026"),
                    utc_now_iso(),
                ),
            )

        # Seed initial alert rule version if none exist
        cur = conn.execute("SELECT COUNT(*) AS cnt FROM alert_rules")
        if cur.fetchone()["cnt"] == 0:
            now = utc_now_iso()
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
                    1,
                    DEFAULT_ALERT_RULES["systolic_high"],
                    DEFAULT_ALERT_RULES["systolic_critical"],
                    DEFAULT_ALERT_RULES["diastolic_high"],
                    DEFAULT_ALERT_RULES["diastolic_critical"],
                    DEFAULT_ALERT_RULES["rolling_7d_systolic_high"],
                    DEFAULT_ALERT_RULES["rolling_slope_alert"],
                    DEFAULT_ALERT_RULES["min_adherence_rate"],
                    DEFAULT_ALERT_RULES["variability_std_high"],
                    "system_seed",
                    f"Initial baseline thresholds (processing v{PROCESSING_VERSION})",
                    now,
                ),
            )
            conn.execute(
                """
                INSERT INTO config_audit_log (rule_version, changed_by, changes_json, reason, created_at)
                VALUES (?, ?, ?, ?, ?)
                """,
                (
                    1,
                    "system_seed",
                    json.dumps(DEFAULT_ALERT_RULES),
                    "Initial baseline thresholds",
                    now,
                ),
            )

        conn.commit()
    finally:
        conn.close()


def get_latest_alert_rules(conn: sqlite3.Connection) -> dict:
    row = conn.execute(
        "SELECT * FROM alert_rules ORDER BY version DESC LIMIT 1"
    ).fetchone()
    return dict(row) if row else {**DEFAULT_ALERT_RULES, "version": 1}
