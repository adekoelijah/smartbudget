import Notification from "../models/Notification.js";

export const createTransactionNotification = ({ userId, title, message, metadata = {} }) =>
  Notification.create({ user: userId, type: "transaction", title, message, metadata });
