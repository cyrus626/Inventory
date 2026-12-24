import { api } from "./client";

export const salesApi = {
  list: async (params) => (await api.get("/sales", { params })).data,
  get: async (id) => (await api.get(`/sales/${id}`)).data,
  create: async (body) => (await api.post("/sales", body)).data,
  voidSale: async (id, reason) => (await api.post(`/sales/${id}/void`, { reason })).data,
};