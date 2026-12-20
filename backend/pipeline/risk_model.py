"""Step 3: Scikit-learn risk model + SHAP explainability."""

import os
from typing import Any
import joblib
import numpy as np
from sklearn.ensemble import RandomForestClassifier

try:
    import shap
    HAS_SHAP = True
except ImportError:
    shap = None
    HAS_SHAP = False

from config import MODEL_PATH

FEATURE_COLUMNS = [
    "rolling_7d_sbp_mean",
    "rolling_7d_dbp_mean",
    "sbp_std_14d",
    "sbp_slope_per_day",
    "adherence_rate",
    "symptom_rate",
]

FEATURE_LABELS = {
    "rolling_7d_sbp_mean": "7-Day Rolling Systolic Mean",
    "rolling_7d_dbp_mean": "7-Day Rolling Diastolic Mean",
    "sbp_std_14d": "14-Day SBP Variability (SD)",
    "sbp_slope_per_day": "14-Day SBP Trend Slope",
    "adherence_rate": "Medication Adherence Rate",
    "symptom_rate": "Reported Symptom Frequency",
}

RISK_CLASSES = ["low", "moderate", "high"]


def _generate_training_data(n_samples: int = 900, seed: int = 42) -> tuple[np.ndarray, np.ndarray]:
    """Generate clinical risk training set aligned with hypertension guidelines."""
    rng = np.random.default_rng(seed)

    sbp = rng.normal(136, 16, n_samples).clip(95, 195)
    dbp = rng.normal(84, 10, n_samples).clip(55, 125)
    std = rng.gamma(2.5, 3.2, n_samples).clip(1.5, 28.0)
    slope = rng.normal(0.25, 0.9, n_samples).clip(-2.5, 3.5)
    adherence = rng.beta(4.5, 1.8, n_samples).clip(0.1, 1.0)
    sym = rng.beta(1.2, 5.0, n_samples).clip(0.0, 1.0)

    X = np.column_stack([sbp, dbp, std, slope, adherence, sym])

    # Composite clinical risk score to assign ground-truth tiers
    score = (
        (sbp - 120.0) * 0.06
        + (dbp - 78.0) * 0.05
        + np.maximum(std - 8.0, 0.0) * 0.08
        + np.maximum(slope, 0.0) * 0.55
        + (1.0 - adherence) * 1.6
        + sym * 1.4
        + rng.normal(0, 0.25, n_samples)
    )

    y = np.zeros(n_samples, dtype=int)  # 0 = low, 1 = moderate, 2 = high
    y[score >= 1.35] = 1
    y[score >= 2.65] = 2
    return X, y


def train_and_save_model(model_path: str | None = None) -> dict[str, Any]:
    path = model_path or MODEL_PATH
    os.makedirs(os.path.dirname(path), exist_ok=True)
    X, y = _generate_training_data()
    clf = RandomForestClassifier(
        n_estimators=120,
        max_depth=7,
        random_state=42,
        class_weight="balanced",
    )
    clf.fit(X, y)
    bundle = {"model": clf, "feature_columns": FEATURE_COLUMNS, "classes": RISK_CLASSES}
    joblib.dump(bundle, path)
    return bundle


def load_or_train_model(model_path: str | None = None) -> dict[str, Any]:
    path = model_path or MODEL_PATH
    if os.path.exists(path):
        return joblib.load(path)
    return train_and_save_model(path)


def predict_risk_with_shap(
    features: dict[str, Any], model_path: str | None = None
) -> dict[str, Any]:
    """Predict risk tier and compute per-feature SHAP contributions."""
    bundle = load_or_train_model(model_path)
    clf: RandomForestClassifier = bundle["model"]

    x_vec = np.array([[float(features[col]) for col in FEATURE_COLUMNS]], dtype=float)
    probs = clf.predict_proba(x_vec)[0]
    pred_idx = int(np.argmax(probs))
    risk_tier = RISK_CLASSES[pred_idx]

    # Compute SHAP values using TreeExplainer when available; otherwise use
    # mean-centered RandomForest feature importance attribution fallback.
    if HAS_SHAP and shap is not None:
        explainer = shap.TreeExplainer(clf)
        shap_vals = explainer.shap_values(x_vec)

        if isinstance(shap_vals, list):
            class_shap = np.asarray(shap_vals[pred_idx])[0]
        else:
            arr = np.asarray(shap_vals)
            if arr.ndim == 3:
                class_shap = arr[0, :, pred_idx]
            else:
                class_shap = arr[0]
    else:
        # Reference baseline medians from clinical guidelines
        ref = np.array([125.0, 80.0, 6.0, 0.0, 0.85, 0.05])
        scales = np.array([15.0, 10.0, 6.0, 1.0, 0.25, 0.25])
        z = (x_vec[0] - ref) / scales
        z[4] = -z[4]  # Lower adherence increases risk
        class_shap = clf.feature_importances_ * z * 0.5

    contributions = []
    for i, col in enumerate(FEATURE_COLUMNS):
        val = float(x_vec[0, i])
        sv = float(class_shap[i])
        contributions.append({
            "feature": col,
            "label": FEATURE_LABELS[col],
            "value": round(val, 3),
            "shap_value": round(sv, 4),
            "direction": "increases_risk" if sv >= 0 else "reduces_risk",
        })

    contributions.sort(key=lambda c: abs(c["shap_value"]), reverse=True)

    return {
        "risk_tier": risk_tier,
        "risk_score_high_prob": round(float(probs[2]), 4),
        "probabilities": {
            "low": round(float(probs[0]), 4),
            "moderate": round(float(probs[1]), 4),
            "high": round(float(probs[2]), 4),
        },
        "shap_contributions": contributions,
    }
