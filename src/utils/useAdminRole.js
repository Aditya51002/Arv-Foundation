import { useState, useEffect } from "react";
import { api } from "./apiClient.js";
import { isAdminAuthed } from "./adminAuth.js";

let cachedAdmin = null;
let inflightPromise = null;

export function clearAdminRoleCache() {
  cachedAdmin = null;
  inflightPromise = null;
}

export async function fetchAdminMe() {
  if (!isAdminAuthed()) return null;
  if (cachedAdmin) return cachedAdmin;
  if (!inflightPromise) {
    inflightPromise = api("/api/admin/me", { auth: "admin" })
      .then((data) => {
        cachedAdmin = data;
        return data;
      })
      .finally(() => {
        inflightPromise = null;
      });
  }
  return inflightPromise;
}

export function useAdminRole() {
  const [admin, setAdmin] = useState(cachedAdmin);
  const [loading, setLoading] = useState(!cachedAdmin && isAdminAuthed());

  useEffect(() => {
    if (!isAdminAuthed()) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    fetchAdminMe()
      .then((data) => {
        if (!cancelled) setAdmin(data);
      })
      .catch(() => {
        if (!cancelled) setAdmin(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const role = admin?.role || "editor";
  return { admin, role, isOwner: role === "owner", loading };
}
