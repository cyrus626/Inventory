import { api } from "./client";

const get = async (url, params) => (await api.get(url, { params })).data;
const post = async (url, body) => (await api.post(url, body)).data;

export const stockApi = {
  levels: (params) => get("/stock/levels", params),
  movements: (params) => get("/stock/movements", params),
  low: () => get("/stock/low"),
  receive: (body) => post("/stock/receive", body),
  issue: (body) => post("/stock/issue", body),
  transfer: (body) => post("/stock/transfer", body),
  adjust: (body) => post("/stock/adjust", body),
};