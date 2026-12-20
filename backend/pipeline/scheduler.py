"""Step 4: Personalized monitoring schedule generator."""

from typing import Any


def generate_monitoring_schedule(
    features: dict[str, Any],
    rule_result: dict[str, Any],
    ml_result: dict[str, Any],
) -> dict[str, Any]:
    """Produce a personalized home BP monitoring schedule with rationale."""
    rule_sev = rule_result["rule_severity"]
    risk_tier = ml_result["risk_tier"]

    if rule_sev == "critical" or (rule_sev == "high" and risk_tier == "high"):
        frequency = "Twice Daily + Clinician Review (24h)"
        cadence_per_week = 14
        next_check_hours = 12
        action = "Escalate for clinician review; confirm cuff technique and symptom status."
    elif risk_tier == "high" or rule_sev == "high":
        frequency = "Twice Daily (Morning & Evening)"
        cadence_per_week = 14
        next_check_hours = 12
        action = "Monitor morning/evening readings and log medication adherence daily."
    elif risk_tier == "moderate" or rule_sev == "moderate":
        frequency = "Daily (Morning)"
        cadence_per_week = 7
        next_check_hours = 24
        action = "Maintain daily morning check-ins; review adherence if below threshold."
    else:
        frequency = "3x Weekly"
        cadence_per_week = 3
        next_check_hours = 48
        action = "Continue routine 3x/week home monitoring and standard medication schedule."

    rationale = [
        f"ML risk tier: {risk_tier.upper()} (high-risk prob {round(ml_result['risk_score_high_prob'] * 100, 1)}%)",
        f"Rule engine severity: {rule_sev.upper()} ({len(rule_result['triggers'])} active triggers)",
        f"7-day rolling SBP: {features['rolling_7d_sbp_mean']} mmHg | Slope: {features['sbp_slope_per_day']} mmHg/day",
    ]

    return {
        "frequency": frequency,
        "cadence_per_week": cadence_per_week,
        "next_check_hours": next_check_hours,
        "recommended_action": action,
        "rationale": rationale,
    }
