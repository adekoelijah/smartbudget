import api from "./api.js";

/**
 * Normalize any API response into an object
 */
const extractObject = (response) => {
  if (!response || typeof response !== "object") return {};

  if (response.data && typeof response.data === "object") {
    return response.data;
  }

  return response;
};

// Rejects when the request fails, so a page can tell "no records" from "not loaded".
export const listTransactions = async () => {
  const res = await api.get("/transactions");

  if (!Array.isArray(res.data)) throw new Error("Unexpected transactions response");

  return res.data;
};

/* ================================
   CREATE TRANSACTION
================================ */

export const createTransaction = async (data) => {
  try {
    const res = await api.post("/transactions", data);

    return extractObject(res.data);
  } catch (error) {
    console.error("Failed to create transaction:", error);
    throw error;
  }
};

/* ================================
   UPDATE TRANSACTION
================================ */

export const updateTransaction = async (id, data) => {
  try {
    const res = await api.put(`/transactions/${id}`, data);

    return extractObject(res.data);
  } catch (error) {
    console.error("Failed to update transaction:", error);
    throw error;
  }
};

/* ================================
   DELETE TRANSACTION
================================ */

export const deleteTransaction = async (id) => {
  try {
    await api.delete(`/transactions/${id}`);

    return true;
  } catch (error) {
    console.error("Failed to delete transaction:", error);
    throw error;
  }
};
