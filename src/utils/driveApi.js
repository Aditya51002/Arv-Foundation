import { api } from "./apiClient.js";

// 🔓 PUBLIC: Used by Normal Users
export const getDrives = async () => {
  return api("/api/drives/public");
};

// 🔒 ADMIN: Used by Dashboard
export const getAllDrivesAdmin = async (page = 1, limit = 50, active) => {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (active === true || active === false) {
    params.set("active", String(active));
  }
  return api(`/api/admin/drives?${params.toString()}`, { auth: "admin" });
};

export const toggleDriveActive = async (id) => {
  return api(`/api/admin/drives/toggle/${id}`, {
    method: "PUT",
    auth: "admin",
  });
};
