import { api } from "./client";

export function createResourceApi(path) {
  return {
    list: async (params) => (await api.get(path, { params })).data,
    get: async (id) => (await api.get(`${path}/${id}`)).data,
    create: async (body) => (await api.post(path, body)).data,
    update: async (id, body) => (await api.patch(`${path}/${id}`, body)).data,
    remove: async (id) => {
      await api.delete(`${path}/${id}`);
    },
  };
}