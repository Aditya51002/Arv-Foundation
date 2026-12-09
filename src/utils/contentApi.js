import { api } from "./apiClient.js";

export const fetchAllContent = async () => {
  const data = await api("/api/content");
  return data.content || {};
};

export const updateContent = async (contentKey, value, type = "text") => {
  return api(`/api/admin/content/${encodeURIComponent(contentKey)}`, {
    method: "PUT",
    auth: "admin",
    body: {
      value,
      type,
      updatedAt: new Date().toISOString(),
    },
  });
};

export const batchUpdateContent = async (updates) => {
  return api("/api/admin/content/batch", {
    method: "PUT",
    auth: "admin",
    body: {
      updates,
      updatedAt: new Date().toISOString(),
    },
  });
};

export const getContent = async (contentKey, defaultValue = "") => {
  try {
    const allContent = await fetchAllContent();
    return allContent[contentKey]?.value || defaultValue;
  } catch (error) {
    console.warn(`Failed to get content for key ${contentKey}, using default:`, error);
    return defaultValue;
  }
};

export const resetContentToDefaults = async (page = null) => {
  const path = page
    ? `/api/admin/content/reset/${encodeURIComponent(page)}`
    : "/api/admin/content/reset";
  return api(path, {
    method: "POST",
    auth: "admin",
  });
};

export const hasContent = async (contentKey) => {
  try {
    const allContent = await fetchAllContent();
    return !!allContent[contentKey];
  } catch {
    return false;
  }
};

export const getContentStats = async () => {
  try {
    const allContent = await fetchAllContent();
    const totalSlots = Object.keys(allContent).length;
    const filledSlots = Object.values(allContent).filter(
      (item) => item.value && item.value.trim()
    ).length;

    return {
      total: totalSlots,
      filled: filledSlots,
      empty: totalSlots - filledSlots,
      percentage: totalSlots > 0 ? Math.round((filledSlots / totalSlots) * 100) : 0,
    };
  } catch (error) {
    console.error("Error getting content stats:", error);
    return { total: 0, filled: 0, empty: 0, percentage: 0 };
  }
};
