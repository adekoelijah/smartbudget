import api from "./api";

// Resolves to { items, pagination, totals }.
export const getSavingsActivity = async (params, { signal } = {}) =>
  (await api.get("/savings/activity", { params, signal })).data.data;
