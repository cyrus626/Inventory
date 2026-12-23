import axios from "axios";

import { clearToken, getToken } from "@/lib/token";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

// Runs before every request: attach the token if we have one.
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// The auth context registers a function here so this file can tell it "you're logged out".
let onUnauthorized = null;
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

// Runs after every response: a 401 anywhere means the token is missing, expired or revoked.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLoginRequest = error.config?.url === "/auth/login";
    if (error.response?.status === 401 && !isLoginRequest) {
      clearToken();
      onUnauthorized?.();
    }
    return Promise.reject(error);
  },
);