import axios from "axios";
import { Capacitor } from "@capacitor/core";

const runtimeApiUrl = window.PORTFOLIO_CONFIG?.apiUrl;
const defaultApiUrl = Capacitor.isNativePlatform()
  ? "https://www.jayabageshwarischool.site"
  : import.meta.env.PROD ? window.location.origin : "http://localhost:5000";

export const API_ORIGIN = (runtimeApiUrl || import.meta.env.VITE_API_URL || defaultApiUrl).replace(/\/$/, "");

const api = axios.create({
  baseURL: `${API_ORIGIN}/api`,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("adminToken");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  if (config.data instanceof FormData) {
    delete config.headers["Content-Type"];
  }

  return config;
});

export default api;
