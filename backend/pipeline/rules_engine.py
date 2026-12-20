"""Step 3: Clinician-configured alert rules evaluation."""

from typing import Any


def evaluate_rules(features: dict[str, Any], rules: dict[str, Any]) -> dict[str, Any]:
    """Evaluate clinician thresholds against patient features and latest readings."""
    triggers: list[dict[str, Any]] = []
    severity = "low"

    def elevate(level: str) -> None:
        nonlocal severity
        order = {"low": 0, "moderate": 1, "high": 2, "critical": 3}
        if order[level] > order[severity]:
            severity = level

    sbp = features["latest_systolic"]
    dbp = features["latest_diastolic"]
    r7_sbp = features["rolling_7d_sbp_mean"]
    slope = features["sbp_slope_per_day"]
    adherence = features["adherence_rate"]
    std_14d = features["sbp_std_14d"]

    if sbp >= rules["systolic_critical"]:
        elevate("critical")
        triggers.append({
            "rule": "systolic_critical",
            "label": f"Latest SBP {sbp} >= critical threshold {rules['systolic_critical']} mmHg",
            "severity": "critical",
        })
    elif sbp >= rules["systolic_high"]:
        elevate("high")
        triggers.append({
            "rule": "systolic_high",
            "label": f"Latest SBP {sbp} >= high threshold {rules['systolic_high']} mmHg",
            "severity": "high",
        })

    if dbp >= rules["diastolic_critical"]:
        elevate("critical")
        triggers.append({
            "rule": "diastolic_critical",
            "label": f"Latest DBP {dbp} >= critical threshold {rules['diastolic_critical']} mmHg",
            "severity": "critical",
        })
    elif dbp >= rules["diastolic_high"]:
        elevate("high")
        triggers.append({
            "rule": "diastolic_high",
            "label": f"Latest DBP {dbp} >= high threshold {rules['diastolic_high']} mmHg",
            "severity": "high",
        })

    if r7_sbp >= rules["rolling_7d_systolic_high"]:
        elevate("moderate")
        triggers.append({
            "rule": "rolling_7d_systolic_high",
            "label": f"7-day rolling SBP mean {r7_sbp} >= {rules['rolling_7d_systolic_high']} mmHg",
            "severity": "moderate",
        })

    if slope >= rules["rolling_slope_alert"]:
        elevate("high")
        triggers.append({
            "rule": "rolling_slope_alert",
            "label": f"Upward SBP trend +{slope} mmHg/day >= {rules['rolling_slope_alert']}",
            "severity": "high",
        })

    if adherence < rules["min_adherence_rate"]:
        elevate("moderate")
        triggers.append({
            "rule": "min_adherence_rate",
            "label": f"Medication adherence {round(adherence * 100, 1)}% < {round(rules['min_adherence_rate'] * 100, 1)}%",
            "severity": "moderate",
        })

    if std_14d >= rules["variability_std_high"]:
        elevate("moderate")
        triggers.append({
            "rule": "variability_std_high",
            "label": f"14-day SBP variability (SD {std_14d}) >= {rules['variability_std_high']} mmHg",
            "severity": "moderate",
        })

    return {
        "rule_severity": severity,
        "triggers": triggers,
        "rule_version": rules.get("version", 1),
    }
