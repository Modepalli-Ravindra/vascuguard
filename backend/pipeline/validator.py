"""Step 2: Input validation and explicit quality flagging (never silently drop)."""

from datetime import datetime, timezone
from typing import Any

from config import PHYSIO_BOUNDS


def _to_float(val: Any) -> float | None:
    if val is None or val == "":
        return None
    try:
        f = float(val)
        if f != f:  # NaN check
            return None
        return f
    except (TypeError, ValueError):
        return None


def _to_med_flag(val: Any) -> int | None:
    if val is None or val == "":
        return None
    if isinstance(val, bool):
        return 1 if val else 0
    if isinstance(val, (int, float)):
        return 1 if int(val) == 1 else 0
    s = str(val).strip().lower()
    if s in {"1", "true", "yes", "y", "taken"}:
        return 1
    if s in {"0", "false", "no", "n", "missed"}:
        return 0
    return None


def validate_reading(raw: dict[str, Any]) -> dict[str, Any]:
    """Validate a single BP reading and attach explicit quality_flag + quality_notes."""
    notes: list[str] = []
    flag = "valid"

    patient_id = str(raw.get("patient_id") or "").strip()
    if not patient_id:
        flag = "incomplete"
        notes.append("Missing patient_id")

    ts_raw = raw.get("timestamp")
    if ts_raw:
        try:
            ts_str = str(ts_raw).strip().replace("Z", "+00:00")
            parsed_ts = datetime.fromisoformat(ts_str)
            if parsed_ts.tzinfo is None:
                parsed_ts = parsed_ts.replace(tzinfo=timezone.utc)
            timestamp = parsed_ts.isoformat()
        except ValueError:
            timestamp = datetime.now(timezone.utc).isoformat()
            flag = "incomplete"
            notes.append("Invalid timestamp format; defaulted to UTC ingest time")
    else:
        timestamp = datetime.now(timezone.utc).isoformat()
        flag = "incomplete"
        notes.append("Missing timestamp; defaulted to UTC ingest time")

    sbp = _to_float(raw.get("systolic"))
    dbp = _to_float(raw.get("diastolic"))
    hr = _to_float(raw.get("heart_rate"))
    med = _to_med_flag(raw.get("medication_taken"))
    symptoms = str(raw.get("symptoms") or "").strip()
    source = str(raw.get("source") or "home_manual").strip()

    if sbp is None or dbp is None:
        flag = "incomplete"
        notes.append("Missing systolic or diastolic value")
    else:
        if not (PHYSIO_BOUNDS["systolic_min"] <= sbp <= PHYSIO_BOUNDS["systolic_max"]):
            flag = "outlier"
            notes.append(
                f"Systolic {sbp} outside physiological bounds "
                f"[{PHYSIO_BOUNDS['systolic_min']}, {PHYSIO_BOUNDS['systolic_max']}]"
            )
        if not (PHYSIO_BOUNDS["diastolic_min"] <= dbp <= PHYSIO_BOUNDS["diastolic_max"]):
            flag = "outlier"
            notes.append(
                f"Diastolic {dbp} outside physiological bounds "
                f"[{PHYSIO_BOUNDS['diastolic_min']}, {PHYSIO_BOUNDS['diastolic_max']}]"
            )
        if sbp <= dbp:
            flag = "outlier"
            notes.append("Systolic <= Diastolic (physiologically implausible)")

    if hr is not None and not (
        PHYSIO_BOUNDS["heart_rate_min"] <= hr <= PHYSIO_BOUNDS["heart_rate_max"]
    ):
        if flag == "valid":
            flag = "outlier"
        notes.append(
            f"Heart rate {hr} outside bounds "
            f"[{PHYSIO_BOUNDS['heart_rate_min']}, {PHYSIO_BOUNDS['heart_rate_max']}]"
        )

    if med is None:
        notes.append("Medication adherence not recorded")

    return {
        "patient_id": patient_id,
        "timestamp": timestamp,
        "systolic": sbp,
        "diastolic": dbp,
        "heart_rate": hr,
        "symptoms": symptoms,
        "medication_taken": med,
        "source": source,
        "quality_flag": flag,
        "quality_notes": "; ".join(notes),
    }
