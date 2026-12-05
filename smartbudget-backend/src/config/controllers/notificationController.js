import mongoose from "mongoose";

import Notification, { NOTIFICATION_TYPES } from "../../models/Notification.js";
import User from "../../models/User.js";
import sendControllerError from "../../utils/sendControllerError.js";

const DEFAULT_NOTIFICATION_SETTINGS = Object.freeze({
  financial: {
    transactionAlerts: true,
    spendingAlerts: true,
    budgetWarnings: true,
    billReminders: true,
    goalMilestones: true,
    weeklySummary: true,
  },
  security: { newLogin: true, passwordChanges: true, profileChanges: true, suspiciousActivity: true },
  communication: { productUpdates: false, promotions: false },
  channels: { email: true, push: true, sms: false },
});

const MAX_PAGE = 100000;
const MAX_LIMIT = 50;
const MAX_SEARCH = 100;

const fail = (res, status, code, message) => res.status(status).json({ success: false, code, message });
const succeed = (res, data) => res.status(200).json({ success: true, ...data });
const notFound = (res) => fail(res, 404, "NOTIFICATION_NOT_FOUND", "Notification not found");

// A malformed id cannot match anything, so it is "not found" rather than a server error.
const ownedBy = (req) => (mongoose.isValidObjectId(req.params.id) ? { _id: req.params.id, user: req.user._id } : null);

const readCount = (value, fallback, max) => {
  if (value === undefined) return fallback;
  return typeof value === "string" && /^[1-9]\d*$/.test(value) ? Math.min(Number(value), max) : null;
};

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Returns the database query, or null when a parameter is not usable.
const readQuery = ({ page, limit, type, isRead, q }, userId) => {
  const paging = { page: readCount(page, 1, MAX_PAGE), limit: readCount(limit, 20, MAX_LIMIT) };
  if (!paging.page || !paging.limit) return null;

  const filter = { user: userId };

  if (type !== undefined) {
    if (!NOTIFICATION_TYPES.includes(type)) return null;
    filter.type = type;
  }
  if (isRead !== undefined) {
    if (isRead !== "true" && isRead !== "false") return null;
    filter.isRead = isRead === "true";
  }
  if (q !== undefined) {
    if (typeof q !== "string" || q.length > MAX_SEARCH) return null;
    const text = q.trim();
    if (text) {
      const match = new RegExp(escapeRegex(text), "i");
      filter.$or = [{ title: match }, { message: match }];
    }
  }

  return { filter, ...paging };
};

const countUnread = (userId) => Notification.countDocuments({ user: userId, isRead: false });

export const getNotifications = async (req, res) => {
  try {
    const query = readQuery(req.query, req.user._id);
    if (!query) return fail(res, 400, "INVALID_QUERY", "The notification filters are not valid");

    const { filter, page, limit } = query;
    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Notification.countDocuments(filter),
      countUnread(req.user._id),
    ]);

    return succeed(res, { notifications, unreadCount, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) {
    return sendControllerError(res, error, "Unable to fetch notifications", "GET_NOTIFICATIONS_ERROR:");
  }
};

export const getUnreadCount = async (req, res) => {
  try {
    return succeed(res, { count: await countUnread(req.user._id) });
  } catch (error) {
    return sendControllerError(res, error, "Unable to fetch unread count", "GET_UNREAD_COUNT_ERROR:");
  }
};

export const markNotificationAsRead = async (req, res) => {
  try {
    const owned = ownedBy(req);
    const notification = owned && (await Notification.findOne(owned));
    if (!notification) return notFound(res);

    // Keeps the time it was first read.
    await notification.markAsRead();

    return succeed(res, { notification });
  } catch (error) {
    return sendControllerError(res, error, "Unable to update notification", "MARK_NOTIFICATION_READ_ERROR:");
  }
};

export const markAllNotificationsAsRead = async (req, res) => {
  try {
    await Notification.markAllAsRead(req.user._id);
    return succeed(res, { message: "All notifications marked as read" });
  } catch (error) {
    return sendControllerError(res, error, "Unable to update notifications", "MARK_ALL_NOTIFICATIONS_READ_ERROR:");
  }
};

export const deleteNotification = async (req, res) => {
  try {
    const owned = ownedBy(req);
    const deleted = owned && (await Notification.findOneAndDelete(owned));
    if (!deleted) return notFound(res);

    return succeed(res, { message: "Notification deleted successfully" });
  } catch (error) {
    return sendControllerError(res, error, "Unable to delete notification", "DELETE_NOTIFICATION_ERROR:");
  }
};

export const clearNotifications = async (req, res) => {
  try {
    await Notification.deleteMany({ user: req.user._id });
    return succeed(res, { message: "Notifications cleared successfully" });
  } catch (error) {
    return sendControllerError(res, error, "Unable to clear notifications", "CLEAR_NOTIFICATIONS_ERROR:");
  }
};

const completeSettings = (stored = {}) =>
  Object.fromEntries(
    Object.entries(DEFAULT_NOTIFICATION_SETTINGS).map(([section, defaults]) => [section, { ...defaults, ...stored[section] }])
  );

// Only known boolean switches are written, one path at a time, so unrelated settings are left alone.
const preferenceUpdates = (body) => {
  const updates = {};
  for (const [section, defaults] of Object.entries(DEFAULT_NOTIFICATION_SETTINGS)) {
    for (const key of Object.keys(defaults)) {
      const value = body?.[section]?.[key];
      if (typeof value === "boolean") updates[`notificationSettings.${section}.${key}`] = value;
    }
  }
  return updates;
};

export const getNotificationPreferences = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("notificationSettings").lean();
    if (!user) return fail(res, 404, "USER_NOT_FOUND", "User not found");

    return succeed(res, { settings: completeSettings(user.notificationSettings) });
  } catch (error) {
    return sendControllerError(res, error, "Unable to fetch notification preferences", "GET_NOTIFICATION_PREFERENCES_ERROR:");
  }
};

export const updateNotificationPreferences = async (req, res) => {
  try {
    const updates = preferenceUpdates(req.body);
    if (Object.keys(updates).length === 0) {
      return fail(res, 400, "NO_VALID_PREFERENCES", "No valid notification preferences were provided");
    }

    // An update, not a save: saving would re-validate unrelated profile fields.
    const user = await User.findByIdAndUpdate(req.user._id, { $set: updates }, { new: true, projection: "notificationSettings" }).lean();
    if (!user) return fail(res, 404, "USER_NOT_FOUND", "User not found");

    return succeed(res, {
      message: "Notification preferences updated successfully",
      settings: completeSettings(user.notificationSettings),
    });
  } catch (error) {
    return sendControllerError(res, error, "Unable to update notification preferences", "UPDATE_NOTIFICATION_PREFERENCES_ERROR:");
  }
};
