import {
  Activity,
  ArrowRight,
  Check,
  Database,
  FileCheck2,
  GitBranch,
  LineChart,
  Sliders,
} from "lucide-react";
import VascuGuardLogo from "../components/VascuGuardLogo";

const PIPELINE_STEPS = [
  {
    step: "01",
    title: "Structured Input Capture",
    desc: "Ingests home BP readings, symptoms, medication adherence, and timestamps via manual entry or bulk CSV.",
    icon: Database,
  },
  {
    step: "02",
    title: "Explicit Quality Flagging",
    desc: "Validates physiological bounds and missing fields—flagging incomplete or outlier records without silent drops.",
    icon: FileCheck2,
  },
  {
    step: "03",
    title: "Rolling Trend & Rules + ML",
    desc: "Combines 7d and 14d rolling slopes and clinician thresholds with a Scikit-learn risk model and SHAP.",
    icon: LineChart,
  },
  {
    step: "04",
    title: "Personalized Schedule",
    desc: "Translates rule severity and ML risk tier into actionable home monitoring cadence and review alerts.",
    icon: Activity,
  },
  {
    step: "05",
    title: "Baseline Evaluation",
    desc: "Benchmarks alert sensitivity, precision, and Brier calibration against periodic clinic checks.",
    icon: Sliders,
  },
  {
    step: "06",
    title: "Full Traceability",
    desc: "Records input source, processing version, and immutable rule-change audit logs for reproducible review.",
    icon: GitBranch,
  },
];

export default function LandingPage({ onNavigateAuth }) {
  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-canvas)", position: "relative", overflowX: "hidden" }}>
      <div className="ambient-glow-1" />
      <div className="ambient-glow-2" />
      {/* Top Navbar */}
      <header
        style={{
          height: 68,
          borderBottom: "1px solid var(--border-subtle)",
          background: "rgba(21, 17, 15, 0.82)",
          backdropFilter: "blur(18px) saturate(140%)",
          WebkitBackdropFilter: "blur(18px) saturate(140%)",
          position: "sticky",
          top: 0,
          zIndex: 40,
        }}
      >
        <div
          style={{
            maxWidth: 1560,
            height: "100%",
            margin: "0 auto",
            padding: "0 36px",
            display: "grid",
            gridTemplateColumns: "1fr auto 1fr",
            alignItems: "center",
            gap: 20,
          }}
        >
          <div style={{ justifySelf: "start" }}>
            <VascuGuardLogo size={28} />
          </div>

          <nav
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "4px 6px",
              borderRadius: 999,
              background: "rgba(255, 255, 255, 0.03)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            <a
              href="#"
              style={{
                color: "var(--text-primary)",
                fontSize: 13,
                fontWeight: 500,
                textDecoration: "none",
                padding: "6px 14px",
                borderRadius: 999,
                background: "rgba(171, 118, 75, 0.14)",
              }}
            >
              Overview
            </a>
            <a
              href="#architecture"
              style={{
                color: "var(--text-secondary)",
                fontSize: 13,
                fontWeight: 500,
                textDecoration: "none",
                padding: "6px 14px",
                borderRadius: 999,
              }}
            >
              Architecture
            </a>
            <a
              href="#methodology"
              style={{
                color: "var(--text-secondary)",
                fontSize: 13,
                fontWeight: 500,
                textDecoration: "none",
                padding: "6px 14px",
                borderRadius: 999,
              }}
            >
              Methodology
            </a>
          </nav>

          <div style={{ justifySelf: "end", display: "flex", alignItems: "center", gap: 10 }}>
            <button
              onClick={() => onNavigateAuth("login")}
              style={{
                background: "transparent",
                border: "none",
                color: "var(--text-secondary)",
                fontSize: 13.5,
                fontWeight: 500,
                padding: "8px 14px",
                cursor: "pointer",
              }}
            >
              Sign In
            </button>
            <button className="btn-primary" onClick={() => onNavigateAuth("register")}>
              Clinician Portal <ArrowRight size={15} strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </header>

      {/* Full-Viewport Hero Section with Vintage Editorial Grade & Film Grain */}
      <div style={{ position: "relative", overflow: "hidden" }}>
        <img
          src="/images/hero-telemetry.jpg"
          alt=""
          aria-hidden="true"
          className="animate-slow-drift"
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            opacity: 0.68,
            filter: "sepia(0.38) contrast(1.1) brightness(0.84)",
            pointerEvents: "none",
          }}
        />
        {/* Warm Sepia Vignette */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "radial-gradient(ellipse at center, rgba(24, 19, 16, 0.28) 0%, rgba(21, 17, 15, 0.76) 68%, #15110F 100%)",
            pointerEvents: "none",
          }}
        />
        {/* Vintage Film Grain */}
        <div className="vintage-grain" style={{ position: "absolute", inset: 0 }} />
        <section
          style={{
            maxWidth: 1560,
            minHeight: "calc(100vh - 64px)",
            margin: "0 auto",
            padding: "40px 36px 56px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            position: "relative",
            zIndex: 1,
          }}
        >
          <div
            style={{
              maxWidth: 960,
              width: "100%",
              margin: "0 auto",
              textAlign: "center",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
            }}
          >
            {/* Animated Live Arterial Waveform Graphic */}
            <div
              className="animate-fade-up"
              style={{ marginBottom: 18, opacity: 0.92 }}
              aria-hidden="true"
            >
              <svg width="240" height="32" viewBox="0 0 240 32" fill="none">
                <path
                  d="M0 16 H54 L66 16 L74 6 L84 26 L94 11 L102 16 H142 L150 9 L158 23 L166 16 H240"
                  stroke="rgba(190, 156, 131, 0.2)"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  className="pulse-wave-path"
                  d="M0 16 H54 L66 16 L74 6 L84 26 L94 11 L102 16 H142 L150 9 L158 23 L166 16 H240"
                  stroke="#AB764B"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            <div
              className="font-serif-kicker animate-fade-up"
              style={{
                display: "inline-flex",
                alignItems: "center",
                padding: "6px 16px",
                borderRadius: 999,
                background: "rgba(171, 118, 75, 0.14)",
                border: "1px solid rgba(190, 156, 131, 0.35)",
                backdropFilter: "blur(8px)",
                fontSize: 12.5,
                color: "var(--accent-sand)",
                marginBottom: 18,
                animationDelay: "60ms",
              }}
            >
              CLINICAL DECISION-SUPPORT PROTOTYPE
            </div>

            <h1
              className="font-serif-display animate-fade-up"
              style={{
                fontSize: "clamp(2.85rem, 5.2vw, 4.4rem)",
                fontWeight: 500,
                lineHeight: 1.06,
                letterSpacing: "-0.025em",
                color: "var(--text-primary)",
                textShadow: "0 4px 24px rgba(14, 12, 11, 0.75)",
                marginBottom: 24,
                animationDelay: "120ms",
              }}
            >
              Personalized blood pressure control for remote monitoring.
            </h1>

            <p
              className="animate-fade-up"
              style={{
                color: "var(--text-secondary)",
                fontSize: 17.5,
                lineHeight: 1.65,
                marginBottom: 36,
                maxWidth: 740,
                animationDelay: "180ms",
              }}
            >
              Turn irregular home BP readings, symptoms, and medication adherence logs into
              interpretable rolling trends, SHAP-explained risk alerts, and personalized
              monitoring schedules with full auditability.
            </p>

            <div
              className="animate-fade-up"
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "center",
                gap: 12,
                marginBottom: 32,
                animationDelay: "240ms",
              }}
            >
              <button className="btn-primary" onClick={() => onNavigateAuth("login")}>
                Open Clinician Workspace <ArrowRight size={16} strokeWidth={1.5} />
              </button>
              <button className="btn-secondary" onClick={() => onNavigateAuth("register")}>
                Create Researcher Account
              </button>
            </div>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "center",
                gap: 24,
                fontSize: 13.5,
                color: "var(--text-muted)",
              }}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <Check size={15} strokeWidth={1.75} color="#AB764B" /> Software-only telemetry
              </span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <Check size={15} strokeWidth={1.75} color="#AB764B" /> Scikit-learn + SHAP evidence
              </span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <Check size={15} strokeWidth={1.75} color="#AB764B" /> SQLite audit trail
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* 6-Step Bento Architecture Grid (Below the Fold) */}
      <section
        id="architecture"
        style={{
          maxWidth: 1560,
          margin: "0 auto",
          padding: "72px 36px 96px",
          borderTop: "1px solid var(--border-subtle)",
          position: "relative",
          zIndex: 1,
        }}
      >
        <div style={{ marginBottom: 36, textAlign: "center" }}>
          <div
            className="font-serif-kicker"
            style={{
              display: "inline-flex",
              alignItems: "center",
              padding: "6px 16px",
              borderRadius: 999,
              background: "rgba(171, 118, 75, 0.14)",
              border: "1px solid rgba(190, 156, 131, 0.35)",
              backdropFilter: "blur(8px)",
              fontSize: 12,
              color: "var(--accent-sand)",
              marginBottom: 14,
            }}
          >
            SYSTEM ARCHITECTURE
          </div>
          <h2
            className="font-serif-display"
            style={{
              fontSize: 32,
              fontWeight: 500,
              letterSpacing: "-0.02em",
              color: "var(--text-primary)",
            }}
          >
            Six-Stage Clinical Processing Workflow
          </h2>
        </div>

        <div className="arch-grid-3">
          {PIPELINE_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="panel-shine"
                style={{
                  padding: 28,
                  minHeight: 196,
                  borderRadius: 24,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                }}
              >
                <div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      marginBottom: 16,
                    }}
                  >
                    <span className="font-serif-kicker" style={{ fontSize: 12, color: "var(--accent-bronze)" }}>
                      STEP {item.step}
                    </span>
                    <Icon size={16} strokeWidth={1.5} color="#BE9C83" />
                  </div>
                  <h3 style={{ fontSize: 15.5, fontWeight: 600, marginBottom: 8, letterSpacing: "-0.01em" }}>
                    {item.title}
                  </h3>
                  <p style={{ fontSize: 13.5, color: "var(--text-muted)", lineHeight: 1.6 }}>
                    {item.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Clinical Methodology & Reproducibility Section */}
      <section
        id="methodology"
        style={{
          maxWidth: 1560,
          margin: "0 auto",
          padding: "72px 36px 96px",
          borderTop: "1px solid var(--border-subtle)",
          position: "relative",
          zIndex: 1,
        }}
      >
        <div style={{ marginBottom: 36, textAlign: "center" }}>
          <div
            className="font-serif-kicker"
            style={{
              display: "inline-flex",
              alignItems: "center",
              padding: "6px 16px",
              borderRadius: 999,
              background: "rgba(171, 118, 75, 0.14)",
              border: "1px solid rgba(190, 156, 131, 0.35)",
              backdropFilter: "blur(8px)",
              fontSize: 12,
              color: "var(--accent-sand)",
              marginBottom: 14,
            }}
          >
            CLINICAL METHODOLOGY
          </div>
          <h2
            className="font-serif-display"
            style={{
              fontSize: 32,
              fontWeight: 500,
              letterSpacing: "-0.02em",
              color: "var(--text-primary)",
            }}
          >
            Validation, Baseline Comparison & Governance
          </h2>
        </div>

        <div className="bento-grid-12">
          <div className="panel-shine bento-span-6" style={{ padding: 28, borderRadius: 24 }}>
            <div className="font-serif-kicker" style={{ fontSize: 12, color: "var(--accent-bronze)", marginBottom: 10 }}>
              01 · DATA INTEGRITY
            </div>
            <h3 style={{ fontSize: 17, fontWeight: 600, marginBottom: 10 }}>
              Zero Silent Drops on Incomplete or Noisy Logs
            </h3>
            <p style={{ fontSize: 14, color: "var(--text-muted)", lineHeight: 1.65 }}>
              Every incoming reading is checked against physiological systolic, diastolic, and heart-rate
              bounds. Incomplete or outlier rows are retained in SQLite with explicit quality flags so
              clinicians can audit artifact patterns alongside valid trends.
            </p>
          </div>

          <div className="panel-shine bento-span-6" style={{ padding: 28, borderRadius: 24 }}>
            <div className="font-serif-kicker" style={{ fontSize: 12, color: "var(--accent-bronze)", marginBottom: 10 }}>
              02 · EXPLAINABLE RISK
            </div>
            <h3 style={{ fontSize: 17, fontWeight: 600, marginBottom: 10 }}>
              Combined Rules Engine + Scikit-learn Attribution
            </h3>
            <p style={{ fontSize: 14, color: "var(--text-muted)", lineHeight: 1.65 }}>
              Clinician-configured thresholds operate alongside a trained Random Forest risk classifier.
              Every alert surfaces per-feature risk drivers, active rule triggers, and processing
              assumptions before recommending a monitoring cadence.
            </p>
          </div>

          <div className="panel-shine bento-span-4" style={{ padding: 26, borderRadius: 24 }}>
            <div className="font-serif-kicker" style={{ fontSize: 12, color: "var(--accent-bronze)", marginBottom: 8 }}>
              03 · BASELINE BENCHMARK
            </div>
            <h3 style={{ fontSize: 15.5, fontWeight: 600, marginBottom: 8 }}>
              Sensitivity & Calibration
            </h3>
            <p style={{ fontSize: 13.5, color: "var(--text-muted)", lineHeight: 1.6 }}>
              Evaluates alert sensitivity, precision, and Brier calibration against periodic clinic
              threshold checks on held-out cohorts.
            </p>
          </div>

          <div className="panel-shine bento-span-4" style={{ padding: 26, borderRadius: 24 }}>
            <div className="font-serif-kicker" style={{ fontSize: 12, color: "var(--accent-bronze)", marginBottom: 8 }}>
              04 · VERSIONED AUDIT
            </div>
            <h3 style={{ fontSize: 15.5, fontWeight: 600, marginBottom: 8 }}>
              Immutable Rule Snapshots
            </h3>
            <p style={{ fontSize: 13.5, color: "var(--text-muted)", lineHeight: 1.6 }}>
              Threshold edits create a new rule version with operator identity, timestamp, and reason
              in SQLite for full reproducibility.
            </p>
          </div>

          <div className="panel-shine bento-span-4" style={{ padding: 26, borderRadius: 24 }}>
            <div className="font-serif-kicker" style={{ fontSize: 12, color: "var(--accent-bronze)", marginBottom: 8 }}>
              05 · CLINICAL SCOPE
            </div>
            <h3 style={{ fontSize: 15.5, fontWeight: 600, marginBottom: 8 }}>
              Decision Support Only
            </h3>
            <p style={{ fontSize: 13.5, color: "var(--text-muted)", lineHeight: 1.6 }}>
              Designed for research and clinician-in-the-loop review; patient-level validation is
              required prior to clinical deployment.
            </p>
          </div>
        </div>
      </section>

      <footer
        style={{
          borderTop: "1px solid var(--border-subtle)",
          padding: "24px",
          textAlign: "center",
          fontSize: 12.5,
          color: "var(--text-muted)",
        }}
      >
        Intended for research and clinical decision support only — not independent diagnosis or
        treatment.
      </footer>
    </div>
  );
}
