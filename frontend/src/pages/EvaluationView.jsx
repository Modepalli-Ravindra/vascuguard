import { useEffect, useState } from "react";
import { BarChart3, Info, RefreshCw } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "../api/client";

export default function EvaluationView() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadEval = async () => {
    setLoading(true);
    try {
      const res = await api.getEvaluation();
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEval();
  }, []);

  if (loading && !data) {
    return (
      <div className="panel" style={{ padding: 36, color: "var(--text-secondary)", fontSize: 14 }}>
        Running baseline vs. proposed evaluation...
      </div>
    );
  }

  const ev = data?.evaluation;
  if (!ev) return null;

  const comparisonChart = [
    {
      metric: "Alert Sensitivity",
      Proposed: Math.round(ev.proposed.alert_sensitivity * 100),
      Baseline: Math.round(ev.baseline.alert_sensitivity * 100),
    },
    {
      metric: "Alert Precision",
      Proposed: Math.round(ev.proposed.alert_precision * 100),
      Baseline: Math.round(ev.baseline.alert_precision * 100),
    },
    {
      metric: "High-Risk Sensitivity",
      Proposed: Math.round(ev.proposed.high_risk_sensitivity * 100),
      Baseline: Math.round(ev.baseline.high_risk_sensitivity * 100),
    },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {/* Header */}
      <div
        className="panel"
        style={{
          padding: "20px 24px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <BarChart3 size={18} strokeWidth={1.5} color="#6B6A65" />
          <div>
            <h2 style={{ fontSize: 16, fontWeight: 600, letterSpacing: "-0.01em" }}>
              Evaluation & Baseline Comparison
            </h2>
            <p style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 2 }}>
              Proposed Rolling + Rules + ML Pipeline vs. {ev.baseline.name} (n={ev.cohort_size})
            </p>
          </div>
        </div>

        <button className="btn-secondary" onClick={loadEval}>
          <RefreshCw size={15} strokeWidth={1.5} /> Re-run Evaluation
        </button>
      </div>

      {/* Metric Summary Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 16,
        }}
      >
        <div className="panel" style={{ padding: 20 }}>
          <div style={{ fontSize: 12.5, color: "var(--text-muted)", fontWeight: 500 }}>
            Proposed Alert Sensitivity
          </div>
          <div className="mono" style={{ fontSize: 26, fontWeight: 600, color: "var(--accent-sage)", marginTop: 8 }}>
            {(ev.proposed.alert_sensitivity * 100).toFixed(1)}%
          </div>
          <div className="mono" style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 6 }}>
            Baseline: {(ev.baseline.alert_sensitivity * 100).toFixed(1)}% (
            {ev.sensitivity_gain >= 0 ? "+" : ""}
            {(ev.sensitivity_gain * 100).toFixed(1)}%)
          </div>
        </div>

        <div className="panel" style={{ padding: 20 }}>
          <div style={{ fontSize: 12.5, color: "var(--text-muted)", fontWeight: 500 }}>
            Proposed Brier Score (Lower = Better)
          </div>
          <div className="mono" style={{ fontSize: 26, fontWeight: 600, marginTop: 8 }}>
            {ev.proposed.brier_score}
          </div>
          <div className="mono" style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 6 }}>
            Baseline Brier: {ev.baseline.brier_score}
          </div>
        </div>

        <div className="panel" style={{ padding: 20 }}>
          <div style={{ fontSize: 12.5, color: "var(--text-muted)", fontWeight: 500 }}>
            High-Risk Recall
          </div>
          <div className="mono" style={{ fontSize: 26, fontWeight: 600, marginTop: 8 }}>
            {(ev.proposed.high_risk_sensitivity * 100).toFixed(1)}%
          </div>
          <div className="mono" style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 6 }}>
            Baseline: {(ev.baseline.high_risk_sensitivity * 100).toFixed(1)}%
          </div>
        </div>

        <div className="panel" style={{ padding: 20 }}>
          <div style={{ fontSize: 12.5, color: "var(--text-muted)", fontWeight: 500 }}>
            DB Quality Exceptions
          </div>
          <div className="mono" style={{ fontSize: 26, fontWeight: 600, color: "var(--accent-amber)", marginTop: 8 }}>
            {(ev.quality_exceptions.incomplete || 0) + (ev.quality_exceptions.outlier || 0)}
          </div>
          <div className="mono" style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 6 }}>
            Valid: {ev.quality_exceptions.valid || 0} · Inc: {ev.quality_exceptions.incomplete || 0} · Out:{" "}
            {ev.quality_exceptions.outlier || 0}
          </div>
        </div>
      </div>

      {/* Comparison Chart + Calibration Table */}
      <div className="two-col-equal">
        <div className="panel" style={{ padding: 24 }}>
          <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 16, letterSpacing: "-0.01em" }}>
            Proposed vs. Periodic Clinic Baseline (%)
          </h3>
          <div style={{ width: "100%", height: 270 }}>
            <ResponsiveContainer>
              <BarChart data={comparisonChart} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid stroke="rgba(190,156,131,0.12)" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="metric"
                  tick={{ fill: "#8E837C", fontSize: 11.5 }}
                  axisLine={{ stroke: "rgba(190,156,131,0.18)" }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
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
                <Bar dataKey="Proposed" fill="#AB764B" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Baseline" fill="#605B5E" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel" style={{ padding: 24 }}>
          <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 16, letterSpacing: "-0.01em" }}>
            Probability Calibration Reliability Bins
          </h3>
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
                  <th style={{ padding: "12px 16px", fontWeight: 600 }}>Predicted Bin</th>
                  <th style={{ padding: "12px 16px", fontWeight: 600 }}>Mean Pred</th>
                  <th style={{ padding: "12px 16px", fontWeight: 600 }}>Observed Rate</th>
                  <th style={{ padding: "12px 16px", fontWeight: 600 }}>Samples</th>
                </tr>
              </thead>
              <tbody>
                {ev.calibration_bins.map((b) => (
                  <tr
                    key={b.bin}
                    className="data-row"
                    style={{ borderBottom: "1px solid var(--border-subtle)" }}
                  >
                    <td className="mono" style={{ padding: "14px 16px" }}>{b.bin}</td>
                    <td className="mono" style={{ padding: "14px 16px", color: "var(--text-primary)" }}>
                      {b.mean_predicted}
                    </td>
                    <td className="mono" style={{ padding: "14px 16px", color: "var(--accent-sage)", fontWeight: 500 }}>
                      {b.observed_rate}
                    </td>
                    <td className="mono" style={{ padding: "14px 16px", color: "var(--text-secondary)" }}>
                      {b.count}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Limitations */}
      <div className="panel" style={{ padding: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
          <Info size={16} strokeWidth={1.5} color="#6B6A65" />
          <span style={{ fontSize: 13.5, fontWeight: 600 }}>Scope & Clinical Limitations</span>
        </div>
        <ul
          style={{
            paddingLeft: 18,
            fontSize: 13,
            color: "var(--text-secondary)",
            display: "flex",
            flexDirection: "column",
            gap: 6,
            lineHeight: 1.55,
          }}
        >
          {ev.limitations.map((lim, i) => (
            <li key={i}>{lim}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
