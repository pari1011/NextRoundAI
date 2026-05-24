const isServer = typeof window === "undefined";

export const API_BASE_URL = !isServer
  ? (window.location.hostname === "localhost" ? "http://localhost:8000/api/v1" : `http://${window.location.host}/api/v1`)
  : "http://localhost:8000/api/v1";

export const WS_BASE_URL = !isServer
  ? (window.location.hostname === "localhost" ? "ws://localhost:8000/api/v1" : `ws://${window.location.host}/api/v1`)
  : "ws://localhost:8000/api/v1";

interface FetchOptions extends RequestInit {
  json?: boolean;
}

export async function apiFetch(endpoint: string, options: FetchOptions = {}) {
  const token = !isServer ? localStorage.getItem("token") : null;
  
  const headers = new Headers(options.headers || {});
  
  // Set Authorization
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  
  // Conditionally set Content-Type
  // For file uploads (FormData), let the browser set the boundary header automatically
  const isFormData = options.body instanceof FormData;
  if (!isFormData && !headers.has("Content-Type") && options.json !== false) {
    headers.set("Content-Type", "application/json");
  }
  
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ detail: "Unknown server error" }));
    throw new Error(errorData.detail || "Request failed");
  }
  
  if (response.status === 204) {
    return null;
  }
  
  return response.json();
}
