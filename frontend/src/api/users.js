import { api } from "./client";
import { createResourceApi } from "./resource";

export const usersApi = {
  ...createResourceApi("/users"),
  resetPassword: async (id, newPassword) => {
    await api.post(`/users/${id}/reset-password`, { new_password: newPassword });
  },
};