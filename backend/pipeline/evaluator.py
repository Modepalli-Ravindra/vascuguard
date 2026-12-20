"""Step 5: Evaluation & baseline comparison (sensitivity, calibration, exception review)."""

from typing import Any
import numpy as np
from sklearn.metrics import brier_score_loss, precision_score, recall_score

from pipeline.risk_model import _generate_training_data, load_or_train_model


def run_evaluation(
    rules: dict[str, Any],
    quality_summary: dict[str, int] | None = None,
    model_path: str | None = None,
) -> dict[str, Any]:
    """Compare proposed pipeline vs. periodic clinic/manual threshold baseline."""
    bundle = load_or_train_model(model_path)
    clf = bundle["model"]

    # Held-out evaluation cohort (different seed from training)
    X_eval, y_eval = _generate_training_data(n_samples=400, seed=99)
    y_true_alert = (y_eval >= 1).astype(int)  # Moderate or high risk requires review alert
    y_true_high = (y_eval == 2).astype(int)

    # Proposed model predictions
    probs = clf.predict_proba(X_eval)
    p_alert = probs[:, 1] + probs[:, 2]
    y_pred_proposed = (p_alert >= 0.45).astype(int)

    # Baseline: periodic clinic/manual threshold check (only checks SBP >= threshold or DBP >= threshold)
    sbp_col = X_eval[:, 0]
    dbp_col = X_eval[:, 1]
    y_pred_baseline = (
        (sbp_col >= float(rules.get("systolic_high", 140.0)))
        | (dbp_col >= float(rules.get("diastolic_high", 90.0)))
    ).astype(int)

    proposed_sens = float(recall_score(y_true_alert, y_pred_proposed, zero_division=0))
    proposed_prec = float(precision_score(y_true_alert, y_pred_proposed, zero_division=0))
    baseline_sens = float(recall_score(y_true_alert, y_pred_baseline, zero_division=0))
    baseline_prec = float(precision_score(y_true_alert, y_pred_baseline, zero_division=0))

    # Calibration: Brier score + 5-bin reliability curve for high/moderate alert probability
    brier_proposed = float(brier_score_loss(y_true_alert, p_alert))
    brier_baseline = float(brier_score_loss(y_true_alert, y_pred_baseline.astype(float)))

    bins = np.linspace(0.0, 1.0, 6)
    calibration_bins = []
    for i in range(len(bins) - 1):
        lo, hi = bins[i], bins[i + 1]
        mask = (p_alert >= lo) & (p_alert <= hi if i == len(bins) - 2 else p_alert < hi)
        if np.any(mask):
            calibration_bins.append({
                "bin": f"{int(lo * 100)}-{int(hi * 100)}%",
                "mean_predicted": round(float(p_alert[mask].mean()), 3),
                "observed_rate": round(float(y_true_alert[mask].mean()), 3),
                "count": int(mask.sum()),
            })

    # High-risk sensitivity check
    high_risk_recall_proposed = float(
        recall_score(y_true_high, (probs[:, 2] >= 0.35).astype(int), zero_division=0)
    )
    high_risk_recall_baseline = float(
        recall_score(y_true_high, y_pred_baseline, zero_division=0)
    )

    return {
        "cohort_size": int(len(y_eval)),
        "proposed": {
            "alert_sensitivity": round(proposed_sens, 4),
            "alert_precision": round(proposed_prec, 4),
            "high_risk_sensitivity": round(high_risk_recall_proposed, 4),
            "brier_score": round(brier_proposed, 4),
        },
        "baseline": {
            "name": "Periodic Clinic / Single-Threshold Manual Check",
            "alert_sensitivity": round(baseline_sens, 4),
            "alert_precision": round(baseline_prec, 4),
            "high_risk_sensitivity": round(high_risk_recall_baseline, 4),
            "brier_score": round(brier_baseline, 4),
        },
        "sensitivity_gain": round(proposed_sens - baseline_sens, 4),
        "calibration_bins": calibration_bins,
        "quality_exceptions": quality_summary or {"valid": 0, "incomplete": 0, "outlier": 0},
        "limitations": [
            "Evaluation cohort uses synthetic de-identified clinical trajectories; patient-level clinical validation is required prior to deployment.",
            "System is intended for research and clinical decision support only, not independent diagnosis or treatment.",
        ],
    }
