// ── API Configuration ────────────────────────────
const BASE_URL = "http://localhost:5000";

function getToken() {
  return localStorage.getItem("token");
}

function authHeaders() {
  return {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${getToken()}`,
  };
}

// ── Auth ─────────────────────────────────────────
async function apiRegister(username, email, password) {
  const res = await fetch(`${BASE_URL}/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, email, password }),
  });
  return res.json();
}

async function apiLogin(email, password) {
  const res = await fetch(`${BASE_URL}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  return res.json();
}

// ── Datasets ──────────────────────────────────────
async function apiUpload(file) {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(`${BASE_URL}/upload`, {
    method: "POST",
    headers: { "Authorization": `Bearer ${getToken()}` },
    body: form,
  });
  return res.json();
}

async function apiGetDatasets() {
  const res = await fetch(`${BASE_URL}/datasets`, {
    headers: authHeaders(),
  });
  return res.json();
}

async function apiDeleteDataset(id) {
  const res = await fetch(`${BASE_URL}/dataset/${id}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  return res.json();
}

// ── Query ─────────────────────────────────────────
async function apiQuery(question, dataset_id) {
  const res = await fetch(`${BASE_URL}/query`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ question, dataset_id }),
  });
  return res.json();
}

// ── History ───────────────────────────────────────
async function apiGetHistory(dataset_id) {
  const res = await fetch(`${BASE_URL}/history/${dataset_id}`, {
    headers: authHeaders(),
  });
  return res.json();
}
