-- SQLite schema for Personalized Blood Pressure Control for Remote Patient Monitoring

CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'clinician', -- 'clinician' or 'researcher'
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS patients (
    id TEXT PRIMARY KEY,
    display_code TEXT NOT NULL,           -- De-identified code e.g. PT-1042
    age INTEGER,
    sex TEXT,
    baseline_risk_note TEXT,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS bp_readings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    patient_id TEXT NOT NULL,
    timestamp TEXT NOT NULL,
    systolic REAL,
    diastolic REAL,
    heart_rate REAL,
    symptoms TEXT DEFAULT '',
    medication_taken INTEGER,             -- 1 = yes, 0 = no, NULL = missing
    source TEXT NOT NULL DEFAULT 'home_manual',
    quality_flag TEXT NOT NULL DEFAULT 'valid', -- 'valid', 'incomplete', 'outlier'
    quality_notes TEXT DEFAULT '',
    processing_version TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (patient_id) REFERENCES patients(id)
);

CREATE INDEX IF NOT EXISTS idx_readings_patient_ts
    ON bp_readings (patient_id, timestamp);

CREATE TABLE IF NOT EXISTS alert_rules (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    version INTEGER NOT NULL,
    systolic_high REAL NOT NULL,
    systolic_critical REAL NOT NULL,
    diastolic_high REAL NOT NULL,
    diastolic_critical REAL NOT NULL,
    rolling_7d_systolic_high REAL NOT NULL,
    rolling_slope_alert REAL NOT NULL,
    min_adherence_rate REAL NOT NULL,
    variability_std_high REAL NOT NULL,
    updated_by TEXT NOT NULL,
    change_reason TEXT DEFAULT '',
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS config_audit_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    rule_version INTEGER NOT NULL,
    changed_by TEXT NOT NULL,
    changes_json TEXT NOT NULL,
    reason TEXT DEFAULT '',
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS alerts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    patient_id TEXT NOT NULL,
    severity TEXT NOT NULL,               -- 'low', 'moderate', 'high', 'critical'
    source_type TEXT NOT NULL,            -- 'rule', 'ml_risk', 'combined'
    title TEXT NOT NULL,
    evidence_json TEXT NOT NULL,          -- Rule triggers + SHAP contributions + assumptions
    rule_version INTEGER NOT NULL,
    processing_version TEXT NOT NULL,
    acknowledged INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    FOREIGN KEY (patient_id) REFERENCES patients(id)
);

CREATE TABLE IF NOT EXISTS evaluation_runs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    processing_version TEXT NOT NULL,
    rule_version INTEGER NOT NULL,
    metrics_json TEXT NOT NULL,
    created_at TEXT NOT NULL
);
