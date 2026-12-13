/**
 * Google Maps browser key. It is a publishable key, restricted by website in Google Cloud.
 * While empty, the app shows its built-in distance map instead of Google Maps.
 */
const fromEnv: unknown = import.meta.env["VITE_GOOGLE_MAPS_API_KEY"];

export const GOOGLE_MAPS_API_KEY = typeof fromEnv === "string" ? fromEnv : "";
