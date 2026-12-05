import api from "./api.js";

// Every call rejects on failure or on an unexpected reply, so a page never mistakes either for "nothing here".
const unexpected = () => new Error("Unexpected notifications response");

export const listNotifications = async (params) => {
  const { data } = await api.get("/notifications", { params });
  if (!Array.isArray(data?.notifications) || !data.pagination) throw unexpected();
  return data;
};

export const getUnreadCount = async () => {
  const { data } = await api.get("/notifications/unread-count");
  if (!Number.isInteger(data?.count)) throw unexpected();
  return data.count;
};

export const markAsRead = async (id) => {
  await api.patch(`/notifications/${id}/read`);
};

export const markAllAsRead = async () => {
  await api.patch("/notifications/read-all");
};

export const deleteNotification = async (id) => {
  await api.delete(`/notifications/${id}`);
};

export const clearNotifications = async () => {
  await api.delete("/notifications");
};
