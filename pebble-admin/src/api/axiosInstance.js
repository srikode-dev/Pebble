import axios from "axios";
import { decryptPayload, encryptPayload, getCryptoSession } from "./payloadCrypto.js";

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

const baseURL = envApiUrl || "http://localhost:5000/api/v1";

const axiosInstance = axios.create({ baseURL });

// Send login token and encrypt request payloads with ephemeral ECDH + AES-256-GCM
axiosInstance.interceptors.request.use(async (config) => {
  const token = localStorage.getItem("pebble_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;

  const session = await getCryptoSession(baseURL);
  if (session) {
    config._cryptoKey = session.aesKey;
    config.headers["X-Pebble-Key"] = session.clientKeyHeader;
    if (config.data !== undefined && !(config.data instanceof FormData)) {
      config.data = { e: await encryptPayload(session.aesKey, config.data) };
    }
  }
  return config;
});

// Decrypt responses (and error payloads), and redirect to /login if session ended
axiosInstance.interceptors.response.use(
  async (response) => {
    const key = response.config?._cryptoKey;
    if (key && response.data && typeof response.data.e === "string") {
      response.data = await decryptPayload(key, response.data.e);
    }
    return response;
  },
  async (error) => {
    const key = error.config?._cryptoKey;
    if (key && error.response?.data && typeof error.response.data.e === "string") {
      try {
        error.response.data = await decryptPayload(key, error.response.data.e);
      } catch {
        // Leave original error payload if decryption fails
      }
    }
    if (error.response?.status === 401 && window.location.pathname !== "/login") {
      localStorage.removeItem("pebble_token");
      localStorage.removeItem("pebble_user");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

/** The message to show when a request fails */
export const errorMessage = (error) => {
  if (error.response?.data?.message) return error.response.data.message;
  if (error.response) return "Something went wrong. Please try again.";
  return "Can't reach the server. Please check your connection.";
};

export default axiosInstance;
