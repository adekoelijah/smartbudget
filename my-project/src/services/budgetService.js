import api from "./api.js";

// Rejects on anything but a list, so a bad reply is never shown as "no budgets".
export const getBudgets = async () => {
  const res = await api.get("/budgets");

  if (!Array.isArray(res.data)) throw new Error("Unexpected budgets response");

  return res.data;
};

export const createBudget = async (data) => (await api.post("/budgets", data)).data;

export const updateBudget = async (id, data) => (await api.put(`/budgets/${id}`, data)).data;

export const deleteBudget = async (id) => (await api.delete(`/budgets/${id}`)).data;
