"""Generate synthetic de-identified remote BP monitoring patients and readings."""

from datetime import datetime, timedelta, timezone
import numpy as np

from config import PROCESSING_VERSION
from db.database import get_connection, utc_now_iso
from pipeline.validator import validate_reading


def seed_sample_patients(db_path: str | None = None, force: bool = False) -> dict:
    """Populate 3 realistic de-identified patient profiles if DB has no patients."""
    conn = get_connection(db_path)
    try:
        existing = conn.execute("SELECT COUNT(*) AS cnt FROM patients").fetchone()["cnt"]
        if existing > 0 and not force:
            return {"seeded": False, "reason": "patients_already_exist"}

        if force:
            conn.execute("DELETE FROM alerts")
            conn.execute("DELETE FROM bp_readings")
            conn.execute("DELETE FROM patients")

        rng = np.random.default_rng(42)
        now = datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0)
        created = utc_now_iso()

        patients = [
            ("PT-101", "PT-101 (Controlled)", 54, "F", "Stage 1 HTN on stable ACE-i therapy"),
            ("PT-102", "PT-102 (Drifting / Low Adherence)", 63, "M", "Irregular adherence, rising evening SBP"),
            ("PT-103", "PT-103 (High Variability / Escalating)", 69, "M", "Resistant HTN, intermittent dizziness"),
        ]
        for pid, code, age, sex, note in patients:
            conn.execute(
                """
                INSERT INTO patients (id, display_code, age, sex, baseline_risk_note, created_at)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (pid, code, age, sex, note, created),
            )

        rows_inserted = 0
        days = 21

        for pid, _, _, _, _ in patients:
            for d in range(days, 0, -1):
                for hour in (8, 20):  # Morning & evening home readings
                    ts = (now - timedelta(days=d) + timedelta(hours=hour)).isoformat()

                    if pid == "PT-101":
                        sbp = float(np.round(123 + rng.normal(0, 4.5), 1))
                        dbp = float(np.round(78 + rng.normal(0, 3.0), 1))
                        hr = float(np.round(70 + rng.normal(0, 4.0), 1))
                        med = 1 if rng.random() > 0.05 else 0
                        sym = ""
                    elif pid == "PT-102":
                        drift = (days - d) * 0.85
                        sbp = float(np.round(130 + drift + rng.normal(0, 6.5), 1))
                        dbp = float(np.round(83 + drift * 0.45 + rng.normal(0, 4.0), 1))
                        hr = float(np.round(76 + rng.normal(0, 5.0), 1))
                        med = 1 if rng.random() > 0.35 else 0
                        sym = "mild headache" if sbp > 145 and rng.random() > 0.5 else ""
                    else:
                        drift = (days - d) * 1.15
                        sbp = float(np.round(142 + drift + rng.normal(0, 11.0), 1))
                        dbp = float(np.round(89 + drift * 0.5 + rng.normal(0, 6.0), 1))
                        hr = float(np.round(82 + rng.normal(0, 7.0), 1))
                        med = 1 if rng.random() > 0.42 else 0
                        sym = "dizziness" if sbp > 160 else ("fatigue" if rng.random() > 0.65 else "")

                    # Inject intentional quality issues to demonstrate explicit flagging
                    if pid == "PT-102" and d == 9 and hour == 20:
                        sbp = None  # incomplete reading
                    if pid == "PT-103" and d == 5 and hour == 8:
                        sbp = 285.0  # physiological outlier (cuff artifact)

                    raw = {
                        "patient_id": pid,
                        "timestamp": ts,
                        "systolic": sbp,
                        "diastolic": dbp,
                        "heart_rate": hr,
                        "symptoms": sym,
                        "medication_taken": med,
                        "source": "synthetic_seed",
                    }
                    validated = validate_reading(raw)
                    conn.execute(
                        """
                        INSERT INTO bp_readings (
                            patient_id, timestamp, systolic, diastolic, heart_rate,
                            symptoms, medication_taken, source, quality_flag,
                            quality_notes, processing_version, created_at
                        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (
                            validated["patient_id"],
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
                            created,
                        ),
                    )
                    rows_inserted += 1

        conn.commit()
        return {"seeded": True, "patients": len(patients), "readings": rows_inserted}
    finally:
        conn.close()
