import { API_URL } from "../config";
import { STORAGE_KEYS } from "../constants/storageKeys.js";
import { logoutAdmin } from "./adminAuth.js";
import { logoutUser } from "./userAuth.js";

/**
 * Shared API client with base URL, auth header injection, JSON parsing,
 * and automatic 401 token cleanup + redirect to /login.
 *
 * @param {string} path - API path starting with '/'
 * @param {{ method?: string, body?: any, auth?: "user"|"admin", headers?: Record<string, string>, raw?: boolean }} options
 */
export async function api(path, { method = "GET", body, auth, headers = {}, raw = false } = {}) {
  const requestHeaders = { ...headers };

  if (auth === "admin") {
    const token = localStorage.getItem(STORAGE_KEYS.ADMIN_TOKEN);
    if (token) {
      requestHeaders.Authorization = `Bearer ${token}`;
    }
  } else if (auth === "user") {
    const token = localStorage.getItem(STORAGE_KEYS.USER_TOKEN);
    if (token) {
      requestHeaders.Authorization = `Bearer ${token}`;
    }
  }

  let payload = body;
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  if (body !== undefined && !isFormData) {
    if (!requestHeaders["Content-Type"]) {
      requestHeaders["Content-Type"] = "application/json";
    }
    if (typeof body !== "string") {
      payload = JSON.stringify(body);
    }
  }

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: requestHeaders,
    body: payload,
  });

  if (res.status === 401) {
    if (auth === "admin") {
      logoutAdmin();
    } else if (auth === "user") {
      logoutUser();
    }
    if (typeof window !== "undefined" && window.location.pathname !== "/login") {
      window.location.assign("/login");
    }
    throw new Error("Unauthorized. Please log in again.");
  }

  if (raw) {
    if (!res.ok) {
      throw new Error(`Request failed (${res.status})`);
    }
    return res;
  }

  const contentType = res.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await res.json()
    : { message: await res.text() };

  if (!res.ok) {
    throw new Error(data?.message || `Request failed (${res.status})`);
  }

  return data;
}
