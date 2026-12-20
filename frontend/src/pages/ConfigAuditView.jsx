import { useEffect, useState } from "react";
import { CheckCircle2, History, Sliders } from "lucide-react";
import { api } from "../api/client";

const RULE_FIELDS = [
  { key: "systolic_high", label: "Systolic High Threshold (mmHg)", step: "1" },
  { key: "systolic_critical", label: "Systolic Critical Threshold (mmHg)", step: "1" },
  { key: "diastolic_high", label: "Diastolic High Threshold (mmHg)", step: "1" },
  { key: "diastolic_critical", label: "Diastolic Critical Threshold (mmHg)", step: "1" },
  { key: "rolling_7d_systolic_high", label: "7-Day Rolling SBP Threshold (mmHg)", step: "1" },
  { key: "rolling_slope_alert", label: "Upward Trend Slope Alert (mmHg/day)", step: "0.1" },
  { key: "min_adherence_rate", label: "Minimum Medication Adherence (0–1)", step: "0.05" },
  { key: "variability_std_high", label: "14-Day SBP Variability SD Alert (mmHg)", step: "0.5" },
];

export default function ConfigAuditView() {
  const [rules, setRules] = useState(null);
  const [auditLog, setAuditLog] = useState([]);
  const [reason, setReason] = useState("");
  const [version, setVersion] = useState("");
  const [savedMsg, setSavedMsg] = useState("");
  const [saving, setSaving] = useState(false);

  const loadRules = async () => {
    const res = await api.getRules();
    setRules(res.rules);
    setAuditLog(res.audit_log || []);
    setVersion(res.processing_version);
  };

  useEffect(() => {
    loadRules();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg("");
    try {
      await api.updateRules({
        ...rules,
        change_reason: reason || "Clinician threshold calibration",
      });
      setReason("");
      setSavedMsg("Updated alert rules and recorded immutable audit snapshot.");
      await loadRules();
    } finally {
      setSaving(false);
    }
  };

  if (!rules) {
    return (
      <div className="panel" style={{ padding: 32, color: "var(--text-secondary)", fontSize: 14 }}>
        Loading clinician rule configuration...
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <div className="panel" style={{ padding: 24 }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            marginBottom: 24,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Sliders size={16} strokeWidth={1.5} color="#6B6A65" />
            <div>
              <h2 style={{ fontSize: 16, fontWeight: 600, letterSpacing: "-0.01em" }}>
                Clinician-Configured Alert Rules
              </h2>
              <p style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 2 }}>
                Every threshold update creates a new rule version for reproducibility
              </p>
            </div>
          </div>
          <div className="mono" style={{ fontSize: 12, color: "var(--accent-sage)", fontWeight: 500 }}>
            Active Rule v{rules.version} · Pipeline v{version}
          </div>
        </div>

        <form onSubmit={handleSave}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              gap: 16,
              marginBottom: 20,
            }}
          >
            {RULE_FIELDS.map((f) => (
              <div key={f.key}>
                <label
                  style={{
                    display: "block",
                    fontSize: 12.5,
                    fontWeight: 500,
                    color: "var(--text-primary)",
                    marginBottom: 6,
                  }}
                >
                  {f.label}
                </label>
                <input
                  className="input-field mono"
                  type="number"
                  step={f.step}
                  value={rules[f.key]}
                  onChange={(e) => setRules({ ...rules, [f.key]: Number(e.target.value) })}
                />
              </div>
            ))}
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
            <input
              className="input-field"
              style={{ flex: 1, minWidth: 260 }}
              placeholder="Reason for configuration change (logged in audit trail)..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? "Saving..." : "Save & Version Rules"}
            </button>
          </div>
        </form>

        {savedMsg && (
          <div
            style={{
              marginTop: 16,
              display: "flex",
              alignItems: "center",
              gap: 8,
              color: "var(--accent-sage)",
              fontSize: 13,
              fontWeight: 500,
            }}
          >
            <CheckCircle2 size={15} strokeWidth={1.5} /> {savedMsg}
          </div>
        )}
      </div>

      {/* Audit Trail */}
      <div className="panel" style={{ padding: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
          <History size={16} strokeWidth={1.5} color="#6B6A65" />
          <h3 style={{ fontSize: 15, fontWeight: 600, letterSpacing: "-0.01em" }}>
            Configuration Change Audit Log
          </h3>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table className="data-table" style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr
                style={{
                  borderBottom: "1px solid var(--border-subtle)",
                  color: "var(--text-muted)",
                  textAlign: "left",
                  fontSize: 12,
                }}
              >
                <th style={{ padding: "12px 16px", fontWeight: 600 }}>Version</th>
                <th style={{ padding: "12px 16px", fontWeight: 600 }}>Changed By</th>
                <th style={{ padding: "12px 16px", fontWeight: 600 }}>Reason</th>
                <th style={{ padding: "12px 16px", fontWeight: 600 }}>Timestamp (UTC)</th>
              </tr>
            </thead>
            <tbody>
              {auditLog.map((log) => (
                <tr
                  key={log.id}
                  className="data-row"
                  style={{ borderBottom: "1px solid var(--border-subtle)" }}
                >
                  <td className="mono" style={{ padding: "14px 16px", color: "var(--accent-primary)", fontWeight: 500 }}>
                    v{log.rule_version}
                  </td>
                  <td style={{ padding: "14px 16px" }}>{log.changed_by}</td>
                  <td style={{ padding: "14px 16px", color: "var(--text-secondary)" }}>
                    {log.reason}
                  </td>
                  <td className="mono" style={{ padding: "14px 16px", fontSize: 12.5, color: "var(--text-muted)" }}>
                    {log.created_at.slice(0, 19).replace("T", " ")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
