const isLocalhost = typeof window !== "undefined" && /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname);

export const API_URL =
	import.meta.env.VITE_API_URL ||
	(isLocalhost ? "http://localhost:5000" : "https://arv-foundation-backend.onrender.com");
