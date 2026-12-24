import { api } from "./client";

export async function login(email, password) {
  // Your backend's login uses the OAuth2 form format, not JSON,
  // and the email goes in the field called "username".
  const body = new URLSearchParams({ username: email, password });
  const { data } = await api.post("/auth/login", body);
  return data; // { access_token, token_type }
}

export async function getMe() {
  const { data } = await api.get("/auth/me");
  return data;
}

export async function updateProfile(body) {
  const { data } = await api.patch("/auth/me", body);
  return data;
}

export async function changePassword(body) {
  await api.post("/auth/change-password", body);
}