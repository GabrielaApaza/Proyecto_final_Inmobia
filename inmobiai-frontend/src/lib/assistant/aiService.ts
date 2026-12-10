const configuredUrl = import.meta.env.VITE_AI_SERVICE_URL?.trim();
const currentHost = typeof window === "undefined" ? "localhost" : window.location.hostname;

export const AI_SERVICE_URL = configuredUrl || `http://${currentHost}:8000`;
