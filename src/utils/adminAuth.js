import { STORAGE_KEYS } from "../constants/storageKeys.js";
import { clearAdminRoleCache } from "./useAdminRole.js";

const ADMIN_TOKEN_KEY = STORAGE_KEYS.ADMIN_TOKEN;

export const isAdminAuthed = () => {
  if (typeof window === "undefined") return false;
  return !!localStorage.getItem(ADMIN_TOKEN_KEY);
};

export const loginAdmin = (token) => {
  clearAdminRoleCache();
  localStorage.setItem(ADMIN_TOKEN_KEY, token);
};

export const logoutAdmin = () => {
  clearAdminRoleCache();
  localStorage.removeItem(ADMIN_TOKEN_KEY);
};
