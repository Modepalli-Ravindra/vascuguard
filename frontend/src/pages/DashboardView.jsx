import { useEffect, useState } from "react";
import {
  CalendarClock,
  CheckCircle2,
  FileWarning,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "../api/client";

export default function DashboardView({ selectedPatientId, onSelectPatient }) {
  const [patients, setPatients] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = async (pid = selectedPatientId) => {
    setLoading(true);
    setError("");
    try {
      const pRes = await api.getPatients();
      setPatients(pRes.patients || []);
      const targetId = pid || pRes.patients?.[0]?.id;
      if (targetId) {
        if (targetId !== selectedPatientId) onSelectPatient(targetId);
        const dRes = await api.getPatientDashboard(targetId);
        setDashboard(dRes);
      }
    } catch (err) {
      setError(err.message || "Failed to load patient telemetry");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(selectedPatientId);
  }, [selectedPatientId]);

  if (loading && !dashboard) {
    return (
      <div className="panel" style={{ padding: 48, color: "var(--text-secondary)", fontSize: 14 }}>
        Loading patient telemetry and SHAP attributions...
      </div>
    );
  }

  if (error) {
    return (
      <div className="panel" style={{ padding: 24, color: "var(--accent-crimson)", fontSize: 14 }}>
        {error}
      </div>
    );
  }

  const features = dashboard?.features;
  const ml = dashboard?.ml_risk;
  const rules = dashboard?.rules_evaluation;
  const schedule = dashboard?.schedule;
  const trace = dashboard?.traceability;

  const chartData = (features?.series || []).map((pt) => ({
    ...pt,
    shortDate: pt.timestamp.slice(5, 16).replace("T", " "),
  }));

  const shapRows = ml?.shap_contributions || [];
  const maxShapAbs = Math.max(
    0.05,
    ...shapRows.map((item) => Math.abs(item.shap_value || 0))
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {/* Patient Selector Bento Strip */}
      <div className="bento-grid-12">
        {patients.map((p) => {
          const active = p.id === dashboard?.patient?.id;
          return (
            <button
              key={p.id}
              onClick={() => onSelectPatient(p.id)}
              className={`${active ? "panel-featured" : "panel"} bento-span-4`}
              style={{
                position: "relative",
                overflow: "hidden",
                textAlign: "left",
                padding: 20,
                cursor: "pointer",
                transition: "border-color 0.15s ease, background 0.15s ease",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 8,
                }}
              >
                <span className="font-serif-kicker" style={{ fontSize: 13.5, color: "var(--text-primary)" }}>
                  {p.id}
                </span>
                <span className={`badge badge-${p.risk_tier}`}>{p.risk_tier}</span>
              </div>
              <div style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 12 }}>
                {p.display_code}
              </div>
              <div
                className="mono"
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: 12,
                  color: "var(--text-muted)",
                }}
              >
                <span>
                  BP {p.latest_systolic}/{p.latest_diastolic}
                </span>
                <span>Adherence {Math.round(p.adherence_rate * 100)}%</span>
              </div>
            </button>
          );
        })}
      </div>

      {dashboard && (
        <>
          {/* Header & Traceability Bar with Subtle Blurred Editorial Accent */}
          <div
            className="panel"
            style={{
              position: "relative",
              overflow: "hidden",
              padding: "20px 24px",
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 16,
            }}
          >
            <img
              src="/images/hero-telemetry.jpg"
              alt=""
              aria-hidden="true"
              style={{
                position: "absolute",
                right: 0,
                top: 0,
                width: "45%",
                height: "100%",
                objectFit: "cover",
                opacity: 0.16,
                filter: "blur(3px)",
                maskImage: "linear-gradient(to left, black, transparent)",
                WebkitMaskImage: "linear-gradient(to left, black, transparent)",
                pointerEvents: "none",
              }}
            />
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <h2 style={{ fontSize: 18, fontWeight: 600, letterSpacing: "-0.02em" }}>
                  {dashboard.patient.display_code}
                </h2>
                <span className={`badge badge-${dashboard.overall_severity}`}>
                  Status: {dashboard.overall_severity}
                </span>
              </div>
              <div style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 4 }}>
                {dashboard.patient.baseline_risk_note || "De-identified remote monitoring profile"}
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <div className="mono" style={{ fontSize: 12, color: "var(--text-muted)", textAlign: "right" }}>
                <div>Pipeline v{trace.processing_version}</div>
                <div>Rule Set v{trace.rule_version}</div>
              </div>
              <button className="btn-secondary" onClick={() => loadData(dashboard.patient.id)}>
                <RefreshCw size={15} strokeWidth={1.5} /> Refresh
              </button>
            </div>
          </div>

          {/* 4 KPI Bento Tiles */}
          <div className="bento-grid-12">
            <div className="panel bento-span-3" style={{ padding: 20 }}>
              <div style={{ fontSize: 12.5, color: "var(--text-muted)", fontWeight: 500 }}>
                Latest Valid BP
              </div>
              <div className="mono" style={{ fontSize: 26, fontWeight: 600, marginTop: 8 }}>
                {features.latest_systolic}/{features.latest_diastolic}
                <span style={{ fontSize: 12, fontWeight: 400, color: "var(--text-muted)", marginLeft: 6 }}>
                  mmHg
                </span>
              </div>
            </div>

            <div className="panel bento-span-3" style={{ padding: 20 }}>
              <div style={{ fontSize: 12.5, color: "var(--text-muted)", fontWeight: 500 }}>
                7-Day Rolling Mean
              </div>
              <div className="mono" style={{ fontSize: 26, fontWeight: 600, marginTop: 8, color: "var(--accent-sand)" }}>
                {features.rolling_7d_sbp_mean}/{features.rolling_7d_dbp_mean}
                <span style={{ fontSize: 12, fontWeight: 400, color: "var(--text-muted)", marginLeft: 6 }}>
                  mmHg
                </span>
              </div>
            </div>

            <div className="panel bento-span-3" style={{ padding: 20 }}>
              <div style={{ fontSize: 12.5, color: "var(--text-muted)", fontWeight: 500 }}>
                14-Day SBP Trend Slope
              </div>
              <div
                className="mono"
                style={{
                  fontSize: 26,
                  fontWeight: 600,
                  marginTop: 8,
                  color: features.sbp_slope_per_day >= 1.0 ? "#FCA5A5" : "#6EE7B7",
                }}
              >
                {features.sbp_slope_per_day >= 0 ? "+" : ""}
                {features.sbp_slope_per_day}
                <span style={{ fontSize: 12, fontWeight: 400, color: "var(--text-muted)", marginLeft: 6 }}>
                  mmHg/d
                </span>
              </div>
            </div>

            <div className="panel bento-span-3" style={{ padding: 20 }}>
              <div style={{ fontSize: 12.5, color: "var(--text-muted)", fontWeight: 500 }}>
                Medication Adherence
              </div>
              <div
                className="mono"
                style={{
                  fontSize: 26,
                  fontWeight: 600,
                  marginTop: 8,
                  color: features.adherence_rate < 0.75 ? "#E5B892" : "#6EE7B7",
                }}
              >
                {Math.round(features.adherence_rate * 100)}%
                <span style={{ fontSize: 12, fontWeight: 400, color: "var(--text-muted)", marginLeft: 8 }}>
                  {features.valid_readings}/{features.total_readings} valid
                </span>
              </div>
            </div>
          </div>

          {/* Bento Row: 8-col Chart + 4-col Schedule */}
          <div className="bento-grid-12">
            {/* BP Trend Chart */}
            <div className="panel bento-span-8" style={{ padding: 24 }}>
              <div style={{ marginBottom: 16 }}>
                <h3 style={{ fontSize: 15, fontWeight: 600, letterSpacing: "-0.01em" }}>
                  Blood Pressure Telemetry & Rolling Trend
                </h3>
                <p style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 2 }}>
                  Valid home readings with 5-reading rolling mean and 140 mmHg systolic threshold
                </p>
              </div>
              <div style={{ width: "100%", height: 300 }}>
                <ResponsiveContainer>
                  <LineChart data={chartData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                    <CartesianGrid stroke="rgba(190,156,131,0.12)" strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="shortDate"
                      tick={{ fill: "#8E837C", fontSize: 11 }}
                      axisLine={{ stroke: "rgba(190,156,131,0.18)" }}
                      tickLine={false}
                      minTickGap={28}
                    />
                    <YAxis
                      domain={[55, 200]}
                      tick={{ fill: "#8E837C", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        background: "#161311",
                        border: "1px solid rgba(190,156,131,0.3)",
                        borderRadius: 10,
                        fontSize: 12,
                        color: "#F5EFE9",
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                    <ReferenceLine
                      y={140}
                      stroke="#AB764B"
                      strokeDasharray="4 4"
                      label={{
                        value: "SBP 140",
                        fill: "#AB764B",
                        fontSize: 11,
                        position: "insideTopRight",
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="systolic"
                      name="Systolic (mmHg)"
                      stroke="#F5EFE9"
                      strokeWidth={2}
                      dot={{ r: 2.5, fill: "#F5EFE9" }}
                    />
                    <Line
                      type="monotone"
                      dataKey="rolling_sbp"
                      name="Rolling SBP Mean"
                      stroke="#AB764B"
                      strokeWidth={2}
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="diastolic"
                      name="Diastolic (mmHg)"
                      stroke="#605B5E"
                      strokeWidth={1.6}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Personalized Monitoring Schedule */}
            <div
              className="panel-featured bento-span-4"
              style={{
                padding: 24,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
                  <CalendarClock size={16} strokeWidth={1.5} color="#6B6A65" />
                  <h3 style={{ fontSize: 15, fontWeight: 600, letterSpacing: "-0.01em" }}>
                    Personalized Schedule
                  </h3>
                </div>

                <div className="panel-elevated" style={{ padding: 16, marginBottom: 16 }}>
                  <div
                    className="font-serif-kicker"
                    style={{
                      fontSize: 11.5,
                      color: "var(--text-secondary)",
                      marginBottom: 4,
                    }}
                  >
                    RECOMMENDED CADENCE
                  </div>
                  <div style={{ fontSize: 16, fontWeight: 600, color: "var(--accent-primary)" }}>
                    {schedule.frequency}
                  </div>
                  <div className="mono" style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 6 }}>
                    {schedule.cadence_per_week} checks/week · Next check in {schedule.next_check_hours}h
                  </div>
                </div>

                <p style={{ fontSize: 13.5, color: "var(--text-secondary)", lineHeight: 1.55, marginBottom: 16 }}>
                  {schedule.recommended_action}
                </p>

                <div
                  style={{
                    fontSize: 11.5,
                    fontWeight: 600,
                    letterSpacing: "0.03em",
                    color: "var(--text-muted)",
                    marginBottom: 8,
                  }}
                >
                  EVIDENCE RATIONALE
                </div>
                <ul
                  style={{
                    paddingLeft: 16,
                    fontSize: 12.5,
                    color: "var(--text-secondary)",
                    display: "flex",
                    flexDirection: "column",
                    gap: 6,
                    lineHeight: 1.5,
                  }}
                >
                  {schedule.rationale.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>

              <div
                className="mono"
                style={{
                  marginTop: 16,
                  paddingTop: 14,
                  borderTop: "1px solid var(--border-subtle)",
                  fontSize: 12,
                  color: "var(--text-muted)",
                  display: "flex",
                  justifyContent: "space-between",
                }}
              >
                <span>High-Risk Prob: {Math.round(ml.probabilities.high * 100)}%</span>
                <span>14d SD: {features.sbp_std_14d} mmHg</span>
              </div>
            </div>
          </div>

          {/* Bento Row: 6-col SHAP + 6-col Rules */}
          <div className="bento-grid-12">
            {/* SHAP Contributions */}
            <div className="panel bento-span-6" style={{ padding: 24 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  marginBottom: 20,
                }}
              >
                <div>
                  <h3 style={{ fontSize: 15, fontWeight: 600, letterSpacing: "-0.01em" }}>
                    SHAP Feature Attribution
                  </h3>
                  <p style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 2 }}>
                    Contribution to predicted{" "}
                    <strong style={{ color: "var(--text-primary)" }}>{ml.risk_tier.toUpperCase()}</strong>{" "}
                    risk tier
                  </p>
                </div>
                <span className={`badge badge-${ml.risk_tier}`}>{ml.risk_tier}</span>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {shapRows.map((item) => {
                  const pct = `${Math.min(100, Math.max(4, (Math.abs(item.shap_value) / maxShapAbs) * 100))}%`;
                  const positiveRisk = item.shap_value >= 0;
                  const barColor = positiveRisk ? "#AB764B" : "#6EE7B7";
                  return (
                    <div
                      key={item.feature}
                      style={{
                        display: "grid",
                        gridTemplateColumns: "minmax(170px, 1.2fr) 1fr 72px",
                        alignItems: "center",
                        gap: 14,
                      }}
                    >
                      <span
                        title={item.label}
                        style={{
                          fontSize: 13,
                          color: "var(--text-secondary)",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {item.label}
                      </span>

                      <div
                        style={{
                          height: 8,
                          background: "var(--bg-subtle)",
                          borderRadius: 4,
                          overflow: "hidden",
                        }}
                      >
                        <div
                          style={{
                            width: pct,
                            height: "100%",
                            background: barColor,
                            borderRadius: 4,
                          }}
                        />
                      </div>

                      <span
                        className="mono"
                        style={{
                          fontSize: 12.5,
                          fontWeight: 500,
                          textAlign: "right",
                          color: barColor,
                        }}
                      >
                        {item.shap_value >= 0 ? "+" : ""}
                        {item.shap_value.toFixed(3)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Active Rule Triggers & Assumptions */}
            <div className="panel bento-span-6" style={{ padding: 24 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
                <ShieldAlert size={16} strokeWidth={1.5} color="#6B6A65" />
                <h3 style={{ fontSize: 15, fontWeight: 600, letterSpacing: "-0.01em" }}>
                  Clinician Alert Rules & Quality Assumptions
                </h3>
              </div>

              {rules.triggers.length === 0 ? (
                <div
                  className="panel-elevated"
                  style={{
                    padding: 16,
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    color: "var(--accent-sage)",
                    fontSize: 13.5,
                  }}
                >
                  <CheckCircle2 size={16} strokeWidth={1.5} />
                  No clinician threshold rules triggered for this window.
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 16 }}>
                  {rules.triggers.map((t, idx) => (
                    <div
                      key={idx}
                      className="panel-elevated"
                      style={{
                        padding: "12px 14px",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 12,
                      }}
                    >
                      <span style={{ fontSize: 13, color: "var(--text-primary)" }}>{t.label}</span>
                      <span className={`badge badge-${t.severity}`}>{t.severity}</span>
                    </div>
                  ))}
                </div>
              )}

              {features.assumptions?.length > 0 && (
                <div style={{ marginTop: 16 }}>
                  <div
                    style={{
                      fontSize: 11.5,
                      fontWeight: 600,
                      letterSpacing: "0.03em",
                      color: "var(--text-muted)",
                      marginBottom: 8,
                    }}
                  >
                    PROCESSING ASSUMPTIONS & FLAGS
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {features.assumptions.map((a, i) => (
                      <div
                        key={i}
                        style={{
                          fontSize: 12.5,
                          color: "var(--accent-amber)",
                          display: "flex",
                          alignItems: "flex-start",
                          gap: 8,
                        }}
                      >
                        <FileWarning size={15} strokeWidth={1.5} style={{ flexShrink: 0, marginTop: 2 }} />
                        <span>{a}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Input Quality Audit Table */}
          <div className="panel" style={{ padding: 24 }}>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                marginBottom: 16,
              }}
            >
              <div>
                <h3 style={{ fontSize: 15, fontWeight: 600, letterSpacing: "-0.01em" }}>
                  Recent Input & Quality Flag Log
                </h3>
                <p style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 2 }}>
                  Incomplete and outlier readings are explicitly surfaced for review, never silently dropped
                </p>
              </div>
              <div className="mono" style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                Valid: {features.valid_readings} · Incomplete: {features.incomplete_readings} · Outlier:{" "}
                {features.outlier_readings}
              </div>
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
                    <th style={{ padding: "12px 16px", fontWeight: 600 }}>Timestamp</th>
                    <th style={{ padding: "12px 16px", fontWeight: 600 }}>SBP / DBP</th>
                    <th style={{ padding: "12px 16px", fontWeight: 600 }}>Med Taken</th>
                    <th style={{ padding: "12px 16px", fontWeight: 600 }}>Symptoms</th>
                    <th style={{ padding: "12px 16px", fontWeight: 600 }}>Source</th>
                    <th style={{ padding: "12px 16px", fontWeight: 600 }}>Quality Flag</th>
                    <th style={{ padding: "12px 16px", fontWeight: 600 }}>Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {dashboard.readings.slice(0, 15).map((r) => (
                    <tr
                      key={r.id}
                      className="data-row"
                      style={{ borderBottom: "1px solid var(--border-subtle)" }}
                    >
                      <td className="mono" style={{ padding: "14px 16px", fontSize: 12.5, color: "var(--text-secondary)" }}>
                        {r.timestamp.slice(0, 16).replace("T", " ")}
                      </td>
                      <td className="mono" style={{ padding: "14px 16px", fontWeight: 500 }}>
                        {r.systolic ?? "—"} / {r.diastolic ?? "—"}
                      </td>
                      <td style={{ padding: "14px 16px" }}>
                        {r.medication_taken === 1 ? "Yes" : r.medication_taken === 0 ? "No" : "—"}
                      </td>
                      <td style={{ padding: "14px 16px", color: "var(--text-secondary)" }}>
                        {r.symptoms || "—"}
                      </td>
                      <td className="mono" style={{ padding: "14px 16px", fontSize: 12, color: "var(--text-muted)" }}>
                        {r.source}
                      </td>
                      <td style={{ padding: "14px 16px" }}>
                        <span className={`badge badge-${r.quality_flag}`}>{r.quality_flag}</span>
                      </td>
                      <td style={{ padding: "14px 16px", fontSize: 12.5, color: "var(--text-secondary)" }}>
                        {r.quality_notes || "OK"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
