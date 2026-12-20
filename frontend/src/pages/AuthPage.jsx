import { useState } from "react";
import { ArrowLeft, Check, Eye, EyeOff, Lock } from "lucide-react";
import { api, setToken } from "../api/client";
import VascuGuardLogo from "../components/VascuGuardLogo";

const TRUST_POINTS = [
  "Input validation with explicit incomplete and outlier flags",
  "Rolling 7-day and 14-day trend slopes with adherence context",
  "Clinician-configured alert thresholds with versioned audit log",
  "SHAP feature attributions for every predicted risk tier",
];

export default function AuthPage({ initialMode = "login", onAuthSuccess, onBack }) {
  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState("clinician");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const fillDemo = () => {
    setMode("login");
    setEmail("clinician@bpcontrol.org");
    setPassword("ClinicalBP#2026");
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res =
        mode === "login"
          ? await api.login(email, password)
          : await api.register({ email, password, full_name: fullName, role });
      setToken(res.token);
      onAuthSuccess(res.user);
    } catch (err) {
      setError(err.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-split-grid">
      {/* Left Editorial Panel with Blurred Bespoke Image */}
      <div
        style={{
          position: "relative",
          overflow: "hidden",
          background: "#120E0C",
          borderRight: "1px solid var(--border-subtle)",
          padding: "40px 48px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        <img
          src="/images/auth-editorial.jpg"
          alt=""
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            opacity: 0.55,
            filter: "blur(2px) saturate(1.1)",
            pointerEvents: "none",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(160deg, rgba(14,12,11,0.72) 0%, rgba(22,19,17,0.86) 100%)",
            backdropFilter: "blur(10px)",
            WebkitBackdropFilter: "blur(10px)",
            pointerEvents: "none",
          }}
        />
        <div style={{ position: "relative", zIndex: 1 }}>
          <button
            onClick={onBack}
            style={{
              background: "none",
              border: "none",
              color: "var(--text-secondary)",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              fontSize: 13.5,
              fontWeight: 500,
              cursor: "pointer",
              marginBottom: 48,
            }}
          >
            <ArrowLeft size={15} strokeWidth={1.5} /> Back to Overview
          </button>

          <div style={{ marginBottom: 28 }}>
            <VascuGuardLogo size={32} />
          </div>

          <h2
            className="font-serif-display"
            style={{
              fontSize: "clamp(1.8rem, 2.8vw, 2.35rem)",
              fontWeight: 500,
              lineHeight: 1.18,
              letterSpacing: "-0.02em",
              color: "var(--text-primary)",
              maxWidth: 440,
              marginBottom: 16,
            }}
          >
            Evidence-backed remote blood pressure monitoring with full auditability.
          </h2>

          <p
            style={{
              fontSize: 14.5,
              color: "var(--text-secondary)",
              maxWidth: 420,
              lineHeight: 1.6,
              marginBottom: 36,
            }}
          >
            Review patient trajectories, inspect data quality flags, and calibrate threshold rules
            in one structured workspace.
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {TRUST_POINTS.map((point) => (
              <div
                key={point}
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 10,
                  fontSize: 13.5,
                  color: "var(--text-secondary)",
                }}
              >
                <Check
                  size={16}
                  strokeWidth={1.75}
                  color="#AB764B"
                  style={{ flexShrink: 0, marginTop: 2 }}
                />
                <span>{point}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ position: "relative", zIndex: 1, fontSize: 12, color: "var(--text-muted)", paddingTop: 32 }}>
          Research & clinical decision-support prototype — not independent diagnosis or treatment.
        </div>
      </div>

      {/* Right Glassmorphism Form Panel */}
      <div
        style={{
          position: "relative",
          overflow: "hidden",
          background: "var(--bg-canvas)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "40px 24px",
        }}
      >
        <img
          src="/images/hero-bg.jpg"
          alt=""
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            opacity: 0.35,
            filter: "blur(10px) saturate(1.15)",
            transform: "scale(1.05)",
            pointerEvents: "none",
          }}
        />
        <div
          className="panel-featured"
          style={{
            position: "relative",
            zIndex: 1,
            width: "100%",
            maxWidth: 440,
            padding: 36,
            backdropFilter: "blur(24px) saturate(145%)",
            WebkitBackdropFilter: "blur(24px) saturate(145%)",
          }}
        >
          <div style={{ marginBottom: 28 }}>
            <h1
              style={{
                fontSize: 22,
                fontWeight: 600,
                letterSpacing: "-0.02em",
                marginBottom: 6,
              }}
            >
              {mode === "login" ? "Sign in to your workspace" : "Create operator account"}
            </h1>
            <p style={{ fontSize: 14, color: "var(--text-secondary)" }}>
              {mode === "login"
                ? "Enter your credentials to access patient telemetry."
                : "Register a clinician or researcher profile."}
            </p>
          </div>

          {mode === "login" && (
            <button
              type="button"
              onClick={fillDemo}
              className="panel"
              style={{
                width: "100%",
                padding: "12px 14px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                color: "var(--text-primary)",
                fontSize: 13,
                fontWeight: 500,
                cursor: "pointer",
                marginBottom: 22,
                background: "var(--bg-surface)",
              }}
            >
              <span>Fill Demo Clinician Credentials</span>
              <span className="mono" style={{ fontSize: 11.5, color: "var(--accent-primary)" }}>
                clinician@bpcontrol.org
              </span>
            </button>
          )}

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {mode === "register" && (
              <>
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: 13,
                      fontWeight: 500,
                      marginBottom: 6,
                      color: "var(--text-primary)",
                    }}
                  >
                    Full Name
                  </label>
                  <input
                    className="input-field input-field-lg"
                    type="text"
                    required
                    placeholder="Dr. A. Rao"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </div>
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: 13,
                      fontWeight: 500,
                      marginBottom: 6,
                      color: "var(--text-primary)",
                    }}
                  >
                    Role
                  </label>
                  <select
                    className="input-field input-field-lg"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                  >
                    <option value="clinician">Clinician</option>
                    <option value="researcher">Researcher</option>
                  </select>
                </div>
              </>
            )}

            <div>
              <label
                style={{
                  display: "block",
                  fontSize: 13,
                  fontWeight: 500,
                  marginBottom: 6,
                  color: "var(--text-primary)",
                }}
              >
                Email Address
              </label>
              <input
                className="input-field input-field-lg"
                type="email"
                required
                placeholder="clinician@bpcontrol.org"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  fontSize: 13,
                  fontWeight: 500,
                  marginBottom: 6,
                  color: "var(--text-primary)",
                }}
              >
                Password
              </label>
              <div style={{ position: "relative" }}>
                <input
                  className="input-field input-field-lg"
                  type={showPassword ? "text" : "password"}
                  required
                  placeholder="••••••••"
                  style={{ paddingRight: 42 }}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  style={{
                    position: "absolute",
                    right: 12,
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "none",
                    border: "none",
                    color: "var(--text-muted)",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                  }}
                >
                  {showPassword ? (
                    <EyeOff size={16} strokeWidth={1.5} />
                  ) : (
                    <Eye size={16} strokeWidth={1.5} />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div
                style={{
                  padding: "10px 12px",
                  borderRadius: 8,
                  background: "rgba(248, 113, 113, 0.14)",
                  border: "1px solid rgba(248, 113, 113, 0.3)",
                  color: "#FCA5A5",
                  fontSize: 13,
                }}
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              className="btn-primary"
              disabled={loading}
              style={{ height: 44, marginTop: 4, fontSize: 14 }}
            >
              <Lock size={15} strokeWidth={1.5} />
              {loading
                ? "Authenticating..."
                : mode === "login"
                ? "Sign In to Workspace"
                : "Create Account"}
            </button>
          </form>

          <div
            style={{
              marginTop: 24,
              paddingTop: 20,
              borderTop: "1px solid var(--border-subtle)",
              fontSize: 13.5,
              color: "var(--text-secondary)",
            }}
          >
            {mode === "login" ? (
              <>
                Need an operator account?{" "}
                <button
                  onClick={() => {
                    setMode("register");
                    setError("");
                  }}
                  style={{
                    background: "none",
                    border: "none",
                    color: "var(--accent-primary)",
                    cursor: "pointer",
                    fontWeight: 600,
                  }}
                >
                  Register
                </button>
              </>
            ) : (
              <>
                Already registered?{" "}
                <button
                  onClick={() => {
                    setMode("login");
                    setError("");
                  }}
                  style={{
                    background: "none",
                    border: "none",
                    color: "var(--accent-primary)",
                    cursor: "pointer",
                    fontWeight: 600,
                  }}
                >
                  Sign In
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
