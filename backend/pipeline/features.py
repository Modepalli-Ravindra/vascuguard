"""Step 2: Rolling trend analysis and adherence feature encoding."""

from typing import Any
import numpy as np
import pandas as pd


def compute_patient_features(readings: list[dict[str, Any]]) -> dict[str, Any]:
    """Compute rolling 7d/14d stats, trend slopes, variability, and quality counts."""
    total_count = len(readings)
    if total_count == 0:
        return {
            "total_readings": 0,
            "valid_readings": 0,
            "incomplete_readings": 0,
            "outlier_readings": 0,
            "latest_systolic": 120.0,
            "latest_diastolic": 80.0,
            "rolling_7d_sbp_mean": 120.0,
            "rolling_7d_dbp_mean": 80.0,
            "rolling_14d_sbp_mean": 120.0,
            "sbp_std_14d": 0.0,
            "sbp_slope_per_day": 0.0,
            "adherence_rate": 1.0,
            "symptom_rate": 0.0,
            "series": [],
            "assumptions": ["No readings available yet; baseline defaults shown."],
        }

    df = pd.DataFrame(readings)
    df["ts"] = pd.to_datetime(df["timestamp"], utc=True, errors="coerce")
    df = df.sort_values("ts").reset_index(drop=True)

    quality_counts = df["quality_flag"].value_counts().to_dict()
    valid_df = df[df["quality_flag"] == "valid"].copy()

    assumptions: list[str] = []
    inc_cnt = int(quality_counts.get("incomplete", 0))
    out_cnt = int(quality_counts.get("outlier", 0))
    if inc_cnt > 0 or out_cnt > 0:
        assumptions.append(
            f"Excluded {inc_cnt} incomplete and {out_cnt} outlier readings from rolling trend "
            "calculations while retaining them in the quality audit log."
        )

    if valid_df.empty:
        return {
            "total_readings": total_count,
            "valid_readings": 0,
            "incomplete_readings": inc_cnt,
            "outlier_readings": out_cnt,
            "latest_systolic": 120.0,
            "latest_diastolic": 80.0,
            "rolling_7d_sbp_mean": 120.0,
            "rolling_7d_dbp_mean": 80.0,
            "rolling_14d_sbp_mean": 120.0,
            "sbp_std_14d": 0.0,
            "sbp_slope_per_day": 0.0,
            "adherence_rate": 1.0,
            "symptom_rate": 0.0,
            "series": [],
            "assumptions": assumptions + ["No valid readings available for trend estimation."],
        }

    latest_ts = valid_df["ts"].max()
    w7 = valid_df[valid_df["ts"] >= latest_ts - pd.Timedelta(days=7)]
    w14 = valid_df[valid_df["ts"] >= latest_ts - pd.Timedelta(days=14)]

    rolling_7d_sbp = float(w7["systolic"].mean())
    rolling_7d_dbp = float(w7["diastolic"].mean())
    rolling_14d_sbp = float(w14["systolic"].mean())
    sbp_std_14d = float(w14["systolic"].std(ddof=0)) if len(w14) > 1 else 0.0

    # Linear trend slope (mmHg/day) over 14-day window
    if len(w14) >= 3:
        days_x = (w14["ts"] - w14["ts"].min()).dt.total_seconds() / 86400.0
        if days_x.max() > 0:
            slope = float(np.polyfit(days_x, w14["systolic"].astype(float), 1)[0])
        else:
            slope = 0.0
    else:
        slope = 0.0
        assumptions.append("Fewer than 3 valid readings in 14d window; slope set to 0.0.")

    med_series = df["medication_taken"].dropna()
    adherence_rate = float(med_series.mean()) if len(med_series) > 0 else 1.0
    if len(med_series) == 0:
        assumptions.append("No medication adherence records logged; assumed 100% for scoring.")

    has_sym = df["symptoms"].fillna("").str.strip().ne("")
    symptom_rate = float(has_sym.mean())

    # Build time-series with 7-reading rolling mean for frontend visualization
    valid_df["rolling_sbp"] = valid_df["systolic"].rolling(window=5, min_periods=1).mean().round(1)
    valid_df["rolling_dbp"] = valid_df["diastolic"].rolling(window=5, min_periods=1).mean().round(1)

    series = [
        {
            "id": int(row["id"]) if "id" in row and pd.notna(row["id"]) else idx,
            "timestamp": row["ts"].isoformat(),
            "systolic": float(row["systolic"]),
            "diastolic": float(row["diastolic"]),
            "heart_rate": float(row["heart_rate"]) if pd.notna(row["heart_rate"]) else None,
            "rolling_sbp": float(row["rolling_sbp"]),
            "rolling_dbp": float(row["rolling_dbp"]),
            "medication_taken": int(row["medication_taken"]) if pd.notna(row["medication_taken"]) else None,
            "symptoms": str(row["symptoms"] or ""),
        }
        for idx, row in valid_df.iterrows()
    ]

    return {
        "total_readings": total_count,
        "valid_readings": len(valid_df),
        "incomplete_readings": inc_cnt,
        "outlier_readings": out_cnt,
        "latest_systolic": round(float(valid_df["systolic"].iloc[-1]), 1),
        "latest_diastolic": round(float(valid_df["diastolic"].iloc[-1]), 1),
        "rolling_7d_sbp_mean": round(rolling_7d_sbp, 1),
        "rolling_7d_dbp_mean": round(rolling_7d_dbp, 1),
        "rolling_14d_sbp_mean": round(rolling_14d_sbp, 1),
        "sbp_std_14d": round(sbp_std_14d, 2),
        "sbp_slope_per_day": round(slope, 3),
        "adherence_rate": round(adherence_rate, 3),
        "symptom_rate": round(symptom_rate, 3),
        "series": series,
        "assumptions": assumptions,
    }
