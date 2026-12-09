const isLocalhost =
  typeof window !== "undefined" &&
  /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname);

const envUrl = import.meta.env.VITE_API_URL;

if (!envUrl && import.meta.env.PROD && !isLocalhost) {
  throw new Error("VITE_API_URL is required in production builds");
}

export const API_URL = envUrl || "http://localhost:5000";
