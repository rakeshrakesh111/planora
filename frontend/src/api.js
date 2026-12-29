const API_BASE = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(/\/$/, "");

export function getToken() {
  return localStorage.getItem("planora_token");
}

export function setToken(token) {
  if (token) localStorage.setItem("planora_token", token);
  else localStorage.removeItem("planora_token");
}

export async function api(path, options = {}) {
  const token = getToken();
  const headers = {
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  } catch {
    throw new Error(`Cannot reach the PLANORA backend at ${API_BASE}. Make sure the FastAPI server is running, then refresh this page.`);
  }

  const data = response.status === 204 ? null : await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = data?.detail;
    const message = Array.isArray(detail)
      ? detail.map(item => item.msg || JSON.stringify(item)).join("; ")
      : detail || data?.message;
    throw new Error(message || `Request failed (${response.status})`);
  }
  return data;
}

export const request = (path, method = "GET", body) =>
  api(path, { method, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
