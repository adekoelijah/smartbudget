// Pure presentation rules for the savings challenges page.

import { sumMoney, toMinor } from "../../../../utils/money";
import { scheduleState } from "./challengeSchedule";

export const TYPES = Object.freeze([
  { id: "fixed_amount", label: "Fixed amount" },
  { id: "incremental", label: "Step up" },
  { id: "percentage", label: "Share of income" },
  { id: "no_spend", label: "No spend" },
  { id: "streak", label: "Streak" },
  { id: "custom", label: "Custom" },
]);

export const FREQUENCIES = Object.freeze([
  { id: "daily", label: "Every day", unit: "day" },
  { id: "weekly", label: "Every week", unit: "week" },
  { id: "biweekly", label: "Every 2 weeks", unit: "2 weeks" },
  { id: "monthly", label: "Every month", unit: "month" },
]);

export const TABS = Object.freeze([
  { id: "all", label: "All", statuses: null },
  { id: "active", label: "Active", statuses: ["active"] },
  { id: "paused", label: "Paused", statuses: ["paused"] },
  { id: "draft", label: "Drafts", statuses: ["draft"] },
  { id: "completed", label: "Completed", statuses: ["completed"] },
  { id: "ended", label: "Ended", statuses: ["expired", "failed", "cancelled"] },
]);

export const STATUS_META = Object.freeze({
  draft: { label: "Draft", badge: "border-slate-200 bg-slate-100 text-slate-700", bar: "stroke-slate-400" },
  active: { label: "Active", badge: "border-blue-200 bg-blue-50 text-blue-700", bar: "stroke-blue-600" },
  paused: { label: "Paused", badge: "border-amber-200 bg-amber-50 text-amber-800", bar: "stroke-amber-500" },
  completed: { label: "Completed", badge: "border-emerald-200 bg-emerald-50 text-emerald-800", bar: "stroke-emerald-500" },
  failed: { label: "Failed", badge: "border-red-200 bg-red-50 text-red-700", bar: "stroke-red-400" },
  expired: { label: "Ended", badge: "border-slate-200 bg-slate-100 text-slate-700", bar: "stroke-slate-400" },
  cancelled: { label: "Cancelled", badge: "border-slate-200 bg-slate-100 text-slate-700", bar: "stroke-slate-400" },
});

// Where a challenge is ahead, level or behind its saving schedule.
export const SCHEDULE_META = Object.freeze({
  ahead: { label: "Ahead of schedule", className: "border-emerald-200 bg-emerald-50 text-emerald-800" },
  on_track: { label: "On schedule", className: "border-emerald-200 bg-emerald-50 text-emerald-800" },
  due: { label: "Saving due", className: "border-amber-200 bg-amber-50 text-amber-800" },
  behind: { label: "Behind schedule", className: "border-red-200 bg-red-50 text-red-800" },
  not_started: { label: "Not started", className: "border-slate-200 bg-slate-100 text-slate-700" },
});

export const typeLabel = (id) => TYPES.find((type) => type.id === id)?.label ?? "Challenge";

export const frequencyOf = (challenge) => FREQUENCIES.find(({ id }) => id === challenge.frequency?.type) ?? null;

// Challenge dates are calendar days, so they are compared as YYYY-MM-DD.
export const toDateInput = (date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, "0")).join("-");

const dayNumber = (value) => Date.parse(`${String(value).slice(0, 10)}T00:00:00Z`) / 864e5;

export const formatDay = (value) => {
  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
};

// Days after today until the end date: 0 means it ends today, negative means over.
export const daysLeft = (challenge, now = new Date()) => dayNumber(challenge.endDate) - dayNumber(toDateInput(now));

// The server closes a challenge when its date passes, but only when the user next
// loads the list. Until then the page must not show it as still running.
export const effectiveStatus = (challenge, now = new Date()) =>
  ["draft", "active", "paused"].includes(challenge.status) && daysLeft(challenge, now) < 0 ? "expired" : challenge.status;

export const describeTiming = (challenge, now = new Date()) => {
  if (!["draft", "active", "paused"].includes(effectiveStatus(challenge, now))) return `Ended ${formatDay(challenge.endDate)}`;

  const left = daysLeft(challenge, now);
  if (left === 0) return "Ends today";

  return left === 1 ? "1 day left" : `${left} days left`;
};

// What a challenge that has finished came to, in plain words.
export const describeOutcome = (challenge, money, now = new Date()) => {
  const saved = challenge.progress?.contributedAmount ?? 0;
  const target = challenge.target?.targetAmount ?? 0;
  const percent = Math.floor(challenge.progress?.percentage ?? 0);

  switch (effectiveStatus(challenge, now)) {
    case "completed":
      return `You saved ${money(saved)} and reached the target.`;
    case "expired":
      return `The end date passed with ${money(saved)} of ${money(target)} saved (${percent}%). The challenge was not completed.`;
    case "cancelled":
      return `Cancelled with ${money(saved)} of ${money(target)} saved.`;
    case "failed":
      return `Not completed: ${money(saved)} of ${money(target)} saved.`;
    default:
      return null;
  }
};

// What the user can do with a challenge. "repeat" starts a new one like it and is
// handled on the page; the rest are server actions it will accept.
export const availableActions = (challenge, now = new Date()) => {
  const reached = toMinor(challenge.progress?.contributedAmount) >= toMinor(challenge.target?.targetAmount);
  const complete = reached || challenge.allowEarlyCompletion !== false ? ["complete"] : [];

  switch (effectiveStatus(challenge, now)) {
    case "draft":
      return ["activate", "delete"];
    case "active":
      return ["pause", ...complete, "cancel"];
    case "paused":
      return ["resume", ...complete, "cancel"];
    default:
      return ["repeat", "delete"];
  }
};

export const isRunning = (challenge, now = new Date()) => ["active", "paused"].includes(effectiveStatus(challenge, now));

// Today as the { y, m, d } day the schedule rules use.
export const todayOf = (now = new Date()) => ({ y: now.getFullYear(), m: now.getMonth(), d: now.getDate() });

export const scheduleOf = (challenge, now = new Date()) => scheduleState(challenge, challenge.progress?.contributedAmount ?? 0, todayOf(now));

export const summarize = (challenges, now = new Date()) => {
  const running = challenges.filter((challenge) => isRunning(challenge, now));
  const inNaira = running.filter(({ currency }) => (currency || "NGN") === "NGN");
  const active = inNaira.filter((challenge) => effectiveStatus(challenge, now) === "active");
  const states = active.map((challenge) => scheduleOf(challenge, now));
  const count = (status) => challenges.filter((challenge) => effectiveStatus(challenge, now) === status).length;

  return {
    active: count("active"),
    completed: count("completed"),
    saved: sumMoney(inNaira, (item) => item.progress?.contributedAmount),
    target: sumMoney(inNaira, (item) => item.target?.targetAmount),
    // Due now across active challenges: what keeps all of them on schedule today.
    dueNow: sumMoney(states, (state) => state.dueNow),
    behind: states.filter((state) => state.status === "behind").length,
    otherCurrencies: running.length - inNaira.length,
  };
};

export const filterByTab = (challenges, tabId, now = new Date()) => {
  const statuses = TABS.find(({ id }) => id === tabId)?.statuses;
  return statuses ? challenges.filter((challenge) => statuses.includes(effectiveStatus(challenge, now))) : challenges;
};
