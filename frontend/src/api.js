const API_BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

export function getToken() { return localStorage.getItem("planora_token"); }
export function setToken(token) { token ? localStorage.setItem("planora_token", token) : localStorage.removeItem("planora_token"); }

export async function api(path, options = {}) {
  const token = getToken();
  const headers = { ...(options.body ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers };
  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = response.status === 204 ? null : await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data?.detail || data?.message || `Request failed (${response.status})`);
  return data;
}
export const request = (path, method = "GET", body) => api(path, { method, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });