import { api } from "./apiClient.js";

// 🔓 PUBLIC ROUTES (For Website)

export const fetchAllPlacedImages = async () => {
  return api("/api/images/placed");
};

export const fetchImagesByPlacement = async (prefix) => {
  return api(`/api/images/placement/${encodeURIComponent(prefix)}`);
};

// 🔒 ADMIN ROUTES (For Dashboard)

export const fetchAllImages = async (page = 1, limit = 50) => {
  return api(`/api/admin/images?page=${page}&limit=${limit}`, { auth: "admin" });
};

export const uploadImages = async (imageDataArray) => {
  return api("/api/admin/images", {
    method: "POST",
    auth: "admin",
    body: { images: imageDataArray },
  });
};

export const assignImagePlacement = async (imageId, placement) => {
  return api(`/api/admin/images/${imageId}/placement`, {
    method: "PATCH",
    auth: "admin",
    body: { placement },
  });
};

export const deleteImage = async (imageId) => {
  return api(`/api/admin/images/${imageId}`, {
    method: "DELETE",
    auth: "admin",
  });
};
