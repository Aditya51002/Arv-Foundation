import { STORAGE_KEYS } from "../constants/storageKeys.js";

const ADMIN_AUTH_KEY = STORAGE_KEYS.ADMIN_AUTH;
const ADMIN_TOKEN_KEY = STORAGE_KEYS.ADMIN_TOKEN;

export const isAdminAuthed = () => {
	if (typeof window === "undefined") return false;
	return !!localStorage.getItem(ADMIN_TOKEN_KEY);
};

export const loginAdmin = (token) => {
	localStorage.setItem(ADMIN_AUTH_KEY, "true");
	localStorage.setItem(ADMIN_TOKEN_KEY, token);
};

export const logoutAdmin = () => {
	localStorage.removeItem(ADMIN_AUTH_KEY);
	localStorage.removeItem(ADMIN_TOKEN_KEY);
};
