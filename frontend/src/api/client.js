import axios from "axios";

export const API_BASE = import.meta.env.VITE_API_URL || "";

const client = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
  headers: { "X-CampusVoice-Request": "1" },
});

export function errorMessage(error, fallback) {
  const detail = error.response?.data?.detail;
  return typeof detail === "string" ? detail : detail?.[0]?.msg || fallback;
}

export default client;
