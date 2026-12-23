import { api } from "./client";

export const stockApi = {
  levels: async (params) => (await api.get("/stock/levels", { params })).data,
};