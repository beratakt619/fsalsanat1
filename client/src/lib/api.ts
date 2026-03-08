// API base URL for production (Railway backend)
// In development, this is empty (relative paths work with Vite proxy or same port)
// In production (Netlify), this points to the Railway backend URL
export const API_BASE_URL = import.meta.env.VITE_API_URL || "";
