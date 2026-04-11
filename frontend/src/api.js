// ── API Configuration ─────────────────────────────────────────────────────────
// Backend: Flask on localhost:5000
// All responses are wrapped as: { success: true, data: {...} } or { success: false, error: "..." }

const BASE_URL = "http://localhost:5000";

// ── Token helpers ─────────────────────────────────────────────────────────────
export function getToken() {
  return localStorage.getItem("token");
}

export function setToken(token) {
  localStorage.setItem("token", token);
}

export function clearToken() {
  localStorage.removeItem("token");
}

export function isLoggedIn() {
  return Boolean(getToken());
}

function authHeaders() {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${getToken()}`,
  };
}

// ── Generic fetch wrapper ─────────────────────────────────────────────────────
// Backend wraps all responses as { success, data, error }
// We unwrap and return { data, error } to keep component code clean
async function apiFetch(url, options = {}) {
  try {
    const res  = await fetch(url, options);
    const json = await res.json();

    // Backend uses { success: true, data: {...} } or { success: false, error: "..." }
    if (json.success === false) {
      return { data: null, error: json.error || json.message || `HTTP ${res.status}` };
    }

    // Unwrap data payload — backend puts everything inside json.data
    return { data: json.data ?? json, error: null };

  } catch (err) {
    if (err.name === "TypeError" && err.message.includes("fetch")) {
      return { data: null, error: "Cannot connect to backend — make sure Flask is running on port 5000." };
    }
    return { data: null, error: err.message || "Unknown error" };
  }
}

// ── 1. Register ───────────────────────────────────────────────────────────────
// POST /register  { username, email, password }
// Response data: { message, user: { id, username, email } }
export async function apiRegister(username, email, password) {
  return apiFetch(`${BASE_URL}/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, email, password }),
  });
}

// ── 2. Login ──────────────────────────────────────────────────────────────────
// POST /login  { email, password }
// Response data: { token, user: { id, username, email } }
// Token is stored automatically in localStorage
export async function apiLogin(email, password) {
  const result = await apiFetch(`${BASE_URL}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  if (result.data?.token) {
    setToken(result.data.token);
  }

  return result;
}

// ── 3. Logout (client-side only) ──────────────────────────────────────────────
export function apiLogout() {
  clearToken();
}

// ── 4. Upload file ────────────────────────────────────────────────────────────
// POST /upload  multipart/form-data  field: "file"
// Response data: { message, dataset: { id, filename, row_count, column_count, ... }, auto_summary }
export async function apiUpload(file) {
  const form = new FormData();
  form.append("file", file);

  return apiFetch(`${BASE_URL}/upload`, {
    method: "POST",
    // No Content-Type header — browser sets multipart boundary automatically
    headers: { Authorization: `Bearer ${getToken()}` },
    body: form,
  });
}

// ── 5. List datasets ──────────────────────────────────────────────────────────
// GET /datasets
// Response data: { datasets: [ { id, filename, row_count, column_count, uploaded_at, ... } ] }
export async function apiGetDatasets() {
  return apiFetch(`${BASE_URL}/datasets`, {
    headers: authHeaders(),
  });
}

// ── 6. Delete dataset ─────────────────────────────────────────────────────────
// DELETE /dataset/:id
// Response data: { message }
export async function apiDeleteDataset(id) {
  return apiFetch(`${BASE_URL}/dataset/${id}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
}

// ── 7. Query (Gemini) ─────────────────────────────────────────────────────────
// POST /query  { question: string, dataset_id: number }
// Response data: { answer, chart_data, data, cached, chat_id }
export async function apiQuery(question, dataset_id) {
  return apiFetch(`${BASE_URL}/query`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ question, dataset_id: Number(dataset_id) }),
  });
}

// ── 8. Chat history ───────────────────────────────────────────────────────────
// GET /history/:dataset_id
// Response data: { history: [ { id, question, answer, chart_data, created_at } ] }
export async function apiGetHistory(dataset_id) {
  return apiFetch(`${BASE_URL}/history/${dataset_id}`, {
    headers: authHeaders(),
  });
}

// ── 9. Health check ───────────────────────────────────────────────────────────
// GET /health
// Response data: { status: "ok", service: "TalkWithData API" }
export async function apiHealth() {
  return apiFetch(`${BASE_URL}/health`);
}
