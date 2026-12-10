const configuredUrl = import.meta.env.VITE_BACKEND_URL?.trim();
const currentHost = typeof window === "undefined" ? "localhost" : window.location.hostname;

export const BACKEND_URL = configuredUrl || `http://${currentHost}:8080`;
