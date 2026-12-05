import api from "./api";

export const getPreferences = async () => (await api.get("/preferences")).data.settings;

export const saveTimezone = async (timezone) => (await api.patch("/preferences", { "regional.timezone": timezone })).data.settings;

export const getNotificationSettings = async () => (await api.get("/notifications/preferences")).data.settings;

export const saveTransactionAlerts = async (enabled) =>
  (await api.put("/notifications/preferences", { financial: { transactionAlerts: enabled } })).data.settings;
