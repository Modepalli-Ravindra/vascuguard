import { useEffect, useState } from "react";
import {
  BarChart3,
  LayoutDashboard,
  LogOut,
  PlusCircle,
  Sliders,
} from "lucide-react";
import { api, getToken, setToken } from "./api/client";
import VascuGuardLogo from "./components/VascuGuardLogo";
import LandingPage from "./pages/LandingPage";
import AuthPage from "./pages/AuthPage";
import DashboardView from "./pages/DashboardView";
import InputUploadView from "./pages/InputUploadView";
import ConfigAuditView from "./pages/ConfigAuditView";
import EvaluationView from "./pages/EvaluationView";

const NAV_ITEMS = [
  { id: "dashboard", label: "Patient Telemetry", icon: LayoutDashboard },
  { id: "input", label: "Data Entry / CSV", icon: PlusCircle },
  { id: "config", label: "Clinician Config", icon: Sliders },
  { id: "evaluation", label: "Evaluation", icon: BarChart3 },
];

export default function App() {
  const [view, setView] = useState("landing"); // 'landing' | 'auth' | 'app'
  const [authMode, setAuthMode] = useState("login");
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState("dashboard");
  const [selectedPatientId, setSelectedPatientId] = useState("PT-103");
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setCheckingSession(false);
      return;
    }
    api
      .me()
      .then((res) => {
        setUser(res.user);
        setView("app");
      })
      .catch(() => {
        setToken(null);
      })
      .finally(() => setCheckingSession(false));
  }, []);

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    setView("landing");
  };

  if (checkingSession) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "var(--text-secondary)",
          fontSize: 14,
        }}
      >
        Restoring clinical session...
      </div>
    );
  }

  if (view === "landing") {
    return (
      <LandingPage
        onNavigateAuth={(mode) => {
          setAuthMode(mode);
          setView("auth");
        }}
      />
    );
  }

  if (view === "auth") {
    return (
      <AuthPage
        initialMode={authMode}
        onBack={() => setView("landing")}
        onAuthSuccess={(u) => {
          setUser(u);
          setView("app");
        }}
      />
    );
  }

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", background: "var(--bg-canvas)", position: "relative", overflowX: "hidden" }}>
      <div className="ambient-glow-1" />
      <div className="ambient-glow-2" />
      {/* Full-width Frosted-Glass Sticky Header */}
      <header
        style={{
          height: 68,
          borderBottom: "1px solid var(--border-subtle)",
          background: "rgba(21, 17, 15, 0.84)",
          backdropFilter: "blur(18px) saturate(140%)",
          WebkitBackdropFilter: "blur(18px) saturate(140%)",
          position: "sticky",
          top: 0,
          zIndex: 30,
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
            <VascuGuardLogo size={26} />
          </div>

          <nav
            style={{
              display: "flex",
              alignItems: "center",
              gap: 4,
              padding: 4,
              borderRadius: 12,
              background: "rgba(255, 255, 255, 0.03)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 7,
                    padding: "7px 14px",
                    borderRadius: 9,
                    border: "1px solid",
                    borderColor: active ? "rgba(190, 156, 131, 0.3)" : "transparent",
                    background: active ? "rgba(171, 118, 75, 0.16)" : "transparent",
                    color: active ? "var(--text-primary)" : "var(--text-secondary)",
                    fontSize: 13,
                    fontWeight: active ? 600 : 500,
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                    transition: "background 0.15s ease, color 0.15s ease",
                  }}
                >
                  <Icon
                    size={15}
                    strokeWidth={1.5}
                    color={active ? "#AB764B" : "#BE9C83"}
                  />
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div style={{ justifySelf: "end", display: "flex", alignItems: "center", gap: 14 }}>
            <span style={{ fontSize: 13.5, fontWeight: 500, color: "var(--text-secondary)", whiteSpace: "nowrap" }}>
              {user?.full_name}
            </span>
            <button
              className="btn-secondary"
              onClick={handleLogout}
              style={{ padding: "7px 13px", fontSize: 13 }}
            >
              <LogOut size={15} strokeWidth={1.5} /> Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Wide Spacious Main Workspace */}
      <main
        style={{
          flex: 1,
          maxWidth: 1560,
          width: "100%",
          margin: "0 auto",
          padding: "32px 36px 48px",
          position: "relative",
          zIndex: 1,
        }}
      >
        {tab === "dashboard" && (
          <DashboardView
            selectedPatientId={selectedPatientId}
            onSelectPatient={(id) => setSelectedPatientId(id)}
          />
        )}
        {tab === "input" && (
          <InputUploadView
            selectedPatientId={selectedPatientId}
            onReadingAdded={(pid) => {
              if (pid) setSelectedPatientId(pid);
              setTab("dashboard");
            }}
          />
        )}
        {tab === "config" && <ConfigAuditView />}
        {tab === "evaluation" && <EvaluationView />}
      </main>
    </div>
  );
}
