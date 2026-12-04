import api from "./api";

// Resolves to { summary, goals, insights }.
export const getSavingsInsights = async () => (await api.get("/savings/insights")).data.data;
