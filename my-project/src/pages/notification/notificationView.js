// Filters, links and times for the notifications page.
import { dateKey } from "../../utils/dates.js";

export const SHOWS = Object.freeze([
  { value: "all", label: "All" },
  { value: "unread", label: "Unread" },
]);

export const SEARCH_LIMIT = 100;

export const readFilters = (params) => ({
  show: params.get("show") === "unread" ? "unread" : "all",
  query: (params.get("q") ?? "").slice(0, SEARCH_LIMIT),
  page: Math.max(1, Number.parseInt(params.get("page"), 10) || 1),
});

// The server's query string for one page of results.
export const toQuery = ({ show, query, page }) => {
  const search = new URLSearchParams({ page: String(page), limit: "20" });
  if (show === "unread") search.set("isRead", "false");
  if (query.trim()) search.set("q", query.trim());
  return search.toString();
};

const DESTINATIONS = {
  transaction: { to: "/app/transactions", label: "View transactions" },
  budget: { to: "/app/budgets", label: "View budgets" },
  goal: { to: "/app/smart-save/goals", label: "View goals" },
  report: { to: "/app/reports", label: "View reports" },
  security: { to: "/app/settings/security", label: "Security settings" },
  account: { to: "/app/settings", label: "Account settings" },
};

// A stored link is only followed when it stays inside the app.
const isInternal = (url) => typeof url === "string" && /^\/app(\/|\?|$)/.test(url) && !url.includes("\\");

export const destination = ({ type, actionUrl }) =>
  isInternal(actionUrl) ? { to: actionUrl, label: "Open" } : DESTINATIONS[type] ?? null;

export const normalizeNotification = (item) => ({
  id: String(item._id),
  type: item.type || "system",
  title: item.title || "Notification",
  message: item.message || "",
  unread: !item.isRead,
  createdAt: item.createdAt || "",
  day: dateKey(item.createdAt || ""),
  actionUrl: item.actionUrl,
});

export const timeAgo = (value, now = new Date()) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const minutes = Math.floor((now - date) / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  // Older ones sit under a dated heading, so the clock time is what is missing.
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} hr ago`;
  return date.toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" });
};
