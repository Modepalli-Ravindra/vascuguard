const API_BASE = "/api";

export function getToken() {
  return localStorage.getItem("bp_auth_token");
}

export function setToken(token) {
  if (token) {
    localStorage.setItem("bp_auth_token", token);
  } else {
    localStorage.removeItem("bp_auth_token");
  }
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = { ...(options.headers || {}) };
  if (!(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  health: () => request("/health"),
  login: (email, password) =>
    request("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
  register: (payload) =>
    request("/auth/register", { method: "POST", body: JSON.stringify(payload) }),
  me: () => request("/auth/me"),
  getPatients: () => request("/patients"),
  createPatient: (payload) =>
    request("/patients", { method: "POST", body: JSON.stringify(payload) }),
  getPatientDashboard: (patientId) => request(`/patients/${patientId}/dashboard`),
  addReading: (payload) =>
    request("/readings", { method: "POST", body: JSON.stringify(payload) }),
  uploadCsv: (file) => {
    const form = new FormData();
    form.append("file", file);
    return request("/upload-csv", { method: "POST", body: form });
  },
  getRules: () => request("/config/rules"),
  updateRules: (payload) =>
    request("/config/rules", { method: "PUT", body: JSON.stringify(payload) }),
  getEvaluation: () => request("/evaluation"),
};
