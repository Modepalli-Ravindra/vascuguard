import { useState } from "react";
import { CheckCircle2, Download, PlusCircle, UploadCloud } from "lucide-react";
import { api } from "../api/client";

export default function InputUploadView({ selectedPatientId, onReadingAdded }) {
  const [form, setForm] = useState({
    patient_id: selectedPatientId || "PT-102",
    systolic: "",
    diastolic: "",
    heart_rate: "",
    symptoms: "",
    medication_taken: "1",
    timestamp: new Date().toISOString().slice(0, 16),
  });
  const [submitRes, setSubmitRes] = useState(null);
  const [csvRes, setCsvRes] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitRes(null);
    setLoading(true);
    try {
      const res = await api.addReading({
        ...form,
        systolic: form.systolic === "" ? null : Number(form.systolic),
        diastolic: form.diastolic === "" ? null : Number(form.diastolic),
        heart_rate: form.heart_rate === "" ? null : Number(form.heart_rate),
        medication_taken: form.medication_taken === "" ? null : Number(form.medication_taken),
        source: "home_manual",
      });
      setSubmitRes(res.reading);
      if (onReadingAdded) onReadingAdded(form.patient_id);
    } catch (err) {
      setError(err.message || "Failed to log reading");
    } finally {
      setLoading(false);
    }
  };

  const handleCsvUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setCsvRes(null);
    setLoading(true);
    try {
      const res = await api.uploadCsv(file);
      setCsvRes(res);
      if (onReadingAdded) onReadingAdded();
    } catch (err) {
      setError(err.message || "CSV upload failed");
    } finally {
      setLoading(false);
    }
  };

  const downloadSampleCsv = () => {
    const sample = [
      "patient_id,timestamp,systolic,diastolic,heart_rate,symptoms,medication_taken",
      "PT-102,2026-12-10T08:00:00Z,146,92,78,mild headache,1",
      "PT-102,2026-12-10T20:00:00Z,152,95,82,,0",
      "PT-102,2026-12-11T08:00:00Z,,88,75,missing sbp test,1",
      "PT-102,2026-12-11T20:00:00Z,295,90,80,cuff artifact outlier,1",
    ].join("\n");
    const blob = new Blob([sample], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sample_bp_readings.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="two-col-equal">
      {/* Manual Entry Form */}
      <div className="panel" style={{ padding: 24, display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
          <PlusCircle size={16} strokeWidth={1.5} color="#6B6A65" />
          <h2 style={{ fontSize: 16, fontWeight: 600, letterSpacing: "-0.01em" }}>
            Log Home BP Reading
          </h2>
        </div>
        <p style={{ fontSize: 13.5, color: "var(--text-secondary)", marginBottom: 24 }}>
          Readings are validated against physiological bounds and tagged with an explicit quality flag.
        </p>

        <form
          onSubmit={handleManualSubmit}
          style={{ display: "flex", flexDirection: "column", gap: 16, flex: 1 }}
        >
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: 12.5,
                  fontWeight: 500,
                  color: "var(--text-primary)",
                  marginBottom: 6,
                }}
              >
                Patient ID
              </label>
              <input
                className="input-field mono"
                value={form.patient_id}
                onChange={(e) => setForm({ ...form, patient_id: e.target.value.toUpperCase() })}
                required
              />
            </div>
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: 12.5,
                  fontWeight: 500,
                  color: "var(--text-primary)",
                  marginBottom: 6,
                }}
              >
                Timestamp
              </label>
              <input
                className="input-field mono"
                type="datetime-local"
                value={form.timestamp}
                onChange={(e) => setForm({ ...form, timestamp: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16 }}>
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: 12.5,
                  fontWeight: 500,
                  color: "var(--text-primary)",
                  marginBottom: 6,
                }}
              >
                Systolic (mmHg)
              </label>
              <input
                className="input-field mono"
                type="number"
                placeholder="132"
                value={form.systolic}
                onChange={(e) => setForm({ ...form, systolic: e.target.value })}
              />
            </div>
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: 12.5,
                  fontWeight: 500,
                  color: "var(--text-primary)",
                  marginBottom: 6,
                }}
              >
                Diastolic (mmHg)
              </label>
              <input
                className="input-field mono"
                type="number"
                placeholder="84"
                value={form.diastolic}
                onChange={(e) => setForm({ ...form, diastolic: e.target.value })}
              />
            </div>
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: 12.5,
                  fontWeight: 500,
                  color: "var(--text-primary)",
                  marginBottom: 6,
                }}
              >
                Heart Rate
              </label>
              <input
                className="input-field mono"
                type="number"
                placeholder="74"
                value={form.heart_rate}
                onChange={(e) => setForm({ ...form, heart_rate: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: 12.5,
                  fontWeight: 500,
                  color: "var(--text-primary)",
                  marginBottom: 6,
                }}
              >
                Medication Taken
              </label>
              <select
                className="input-field"
                value={form.medication_taken}
                onChange={(e) => setForm({ ...form, medication_taken: e.target.value })}
              >
                <option value="1">Yes — Taken</option>
                <option value="0">No — Missed</option>
                <option value="">Not Recorded</option>
              </select>
            </div>
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: 12.5,
                  fontWeight: 500,
                  color: "var(--text-primary)",
                  marginBottom: 6,
                }}
              >
                Symptoms (Optional)
              </label>
              <input
                className="input-field"
                placeholder="e.g., dizziness, headache"
                value={form.symptoms}
                onChange={(e) => setForm({ ...form, symptoms: e.target.value })}
              />
            </div>
          </div>

          <div style={{ marginTop: "auto", paddingTop: 8 }}>
            <button type="submit" className="btn-primary" disabled={loading} style={{ width: "100%" }}>
              {loading ? "Validating..." : "Save & Validate Reading"}
            </button>
          </div>
        </form>

        {submitRes && (
          <div className="panel-elevated" style={{ marginTop: 16, padding: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 13, fontWeight: 600 }}>Stored in SQLite</span>
              <span className={`badge badge-${submitRes.quality_flag}`}>{submitRes.quality_flag}</span>
            </div>
            {submitRes.quality_notes && (
              <div style={{ fontSize: 12.5, color: "var(--text-secondary)", marginTop: 6 }}>
                Notes: {submitRes.quality_notes}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bulk CSV Upload */}
      <div className="panel" style={{ padding: 24, display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
          <UploadCloud size={16} strokeWidth={1.5} color="#6B6A65" />
          <h2 style={{ fontSize: 16, fontWeight: 600, letterSpacing: "-0.01em" }}>
            Bulk De-Identified CSV Import
          </h2>
        </div>
        <p style={{ fontSize: 13.5, color: "var(--text-secondary)", marginBottom: 24 }}>
          Expected columns:{" "}
          <span className="mono" style={{ color: "var(--text-primary)", fontSize: 12.5 }}>
            patient_id, timestamp, systolic, diastolic, heart_rate, symptoms, medication_taken
          </span>
        </p>

        <label
          className="panel-elevated"
          style={{
            flex: 1,
            minHeight: 190,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "32px 24px",
            borderStyle: "dashed",
            borderColor: "var(--border-strong)",
            cursor: "pointer",
            marginBottom: 16,
            textAlign: "center",
          }}
        >
          <UploadCloud size={24} strokeWidth={1.5} color="#6B6A65" style={{ marginBottom: 12 }} />
          <span style={{ fontSize: 14, fontWeight: 600, color: "var(--text-primary)" }}>
            Select CSV file to import
          </span>
          <span style={{ fontSize: 12.5, color: "var(--text-muted)", marginTop: 4 }}>
            Every row is validated and flagged (valid, incomplete, or outlier)
          </span>
          <input type="file" accept=".csv" onChange={handleCsvUpload} style={{ display: "none" }} />
        </label>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <button type="button" className="btn-secondary" onClick={downloadSampleCsv} style={{ width: "100%" }}>
            <Download size={15} strokeWidth={1.5} /> Download Sample CSV (with Quality Edge Cases)
          </button>
        </div>

        {csvRes && (
          <div className="panel-elevated" style={{ marginTop: 16, padding: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6, color: "var(--accent-sage)" }}>
              <CheckCircle2 size={16} strokeWidth={1.5} />
              <span style={{ fontWeight: 600, fontSize: 13.5 }}>
                Processed {csvRes.total_processed} rows (v{csvRes.processing_version})
              </span>
            </div>
            <div className="mono" style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>
              Valid: {csvRes.quality_counts.valid || 0} · Incomplete:{" "}
              {csvRes.quality_counts.incomplete || 0} · Outlier: {csvRes.quality_counts.outlier || 0}
            </div>
          </div>
        )}

        {error && (
          <div style={{ marginTop: 14, color: "var(--accent-crimson)", fontSize: 13 }}>{error}</div>
        )}
      </div>
    </div>
  );
}
