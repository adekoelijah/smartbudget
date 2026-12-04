import api from "./api";

const PATH = "/savings/emergency-fund";

// Both resolve to { plan, snapshot, updatedAt }, or null before a plan is saved.
export const getEmergencyFund = async () => (await api.get(PATH)).data.data;

export const saveEmergencyFund = async (plan) => (await api.put(PATH, plan)).data.data;
