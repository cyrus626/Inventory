import { api } from "./client";

export const reportsApi = {
  summary: async (params) => (await api.get("/reports/summary", { params })).data,
};