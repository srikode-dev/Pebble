import axios from "axios";

const normalizeApiUrl = (raw) => {
  const url = raw?.trim().replace(/\/+$/, "");
  if (!url) return "";
  return url.endsWith("/api/v1") ? url : `${url}/api/v1`;
};

const isLocalUrl = (url) => /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(url);
const envApiUrl = normalizeApiUrl(import.meta.env.VITE_API_URL);

// Production builds must get the API URL from Vercel environment variables, never localhost
if (import.meta.env.PROD && (!envApiUrl || isLocalUrl(envApiUrl))) {
  throw new Error("VITE_API_URL must be set to your live API URL in production");
}

const axiosInstance = axios.create({
  baseURL: envApiUrl || "http://localhost:5000/api/v1",
});

// Send the login token with every request
axiosInstance.interceptors.request.use((config) => {
  const token = localStorage.getItem("pebble_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Session ended: forget the login and go back to the login page
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && window.location.pathname !== "/login") {
      localStorage.removeItem("pebble_token");
      localStorage.removeItem("pebble_user");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

/** The message to show when a request fails */
export const errorMessage = (error) => error.response?.data?.message || "Can't reach the server. Please try again.";

export default axiosInstance;
