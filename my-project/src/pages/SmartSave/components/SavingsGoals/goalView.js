// Pure presentation rules for the savings goals page. Goals arrive already
// normalized by useSavingsGoals.

import { sumMoney } from "../../../../utils/money";

const DAY_IN_MS = 24 * 60 * 60 * 1000;

export const DEFAULT_CURRENCY = "NGN";

export const STATUS_STYLES = Object.freeze({
  active: { label: "Active", className: "bg-blue-50 text-blue-700 border-blue-200" },
  completed: { label: "Completed", className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  paused: { label: "Paused", className: "bg-amber-50 text-amber-700 border-amber-200" },
  cancelled: { label: "Cancelled", className: "bg-slate-100 text-slate-600 border-slate-200" },
  expired: { label: "Expired", className: "bg-red-50 text-red-700 border-red-200" },
});

// Mirrors the rules in smartbudget-backend/src/services/savingGoalService.js,
// so the UI never offers an action the API is guaranteed to reject.
export const getGoalActions = (status) => ({
  canEdit: status !== "completed" && status !== "cancelled",
  canPause: status === "active",
  canResume: status === "paused",
  canDelete: status !== "active",
});

const parseDate = (value) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? date : null;
};

// Target dates are calendar days stored as UTC midnight, so they are read in
// UTC. Formatting them in local time shows the previous day west of UTC.
export const formatTargetDate = (value) => {
  const date = parseDate(value);

  if (!date) return "No target date";

  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
};

export const getDaysRemaining = (value, now = new Date()) => {
  const date = parseDate(value);

  if (!date) return null;

  const target = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());

  return Math.round((target - today) / DAY_IN_MS);
};

export const describeTimeRemaining = (days) => {
  if (days === 0) return "Due today";

  const count = Math.abs(days);
  const unit = count === 1 ? "day" : "days";

  return days < 0 ? `${count} ${unit} overdue` : `${count} ${unit}`;
};

// Order in which status groups appear on the page.
const GOAL_GROUPS = Object.freeze([
  { key: "active", title: "In progress", statuses: ["active"] },
  { key: "paused", title: "Paused", statuses: ["paused"] },
  { key: "completed", title: "Completed", statuses: ["completed"] },
  { key: "closed", title: "Closed", statuses: ["cancelled", "expired"] },
]);

export const groupGoals = (goals) => {
  const keyFor = (status) =>
    GOAL_GROUPS.find((group) => group.statuses.includes(status))?.key ?? "active";

  return GOAL_GROUPS.map(({ key, title }) => ({
    key,
    title,
    goals: goals.filter((goal) => keyFor(goal.status) === key),
  })).filter((group) => group.goals.length > 0);
};

export const summarizeGoals = (goals) => {
  const currencies = new Set(goals.map((goal) => goal.currency));
  // Amounts in different currencies cannot be added together.
  const isMixedCurrency = currencies.size > 1;
  const countWithStatus = (status) => goals.filter((goal) => goal.status === status).length;

  const total = (pick) => (isMixedCurrency ? null : sumMoney(goals, pick));
  const totalTarget = total((goal) => goal.targetAmount);
  const totalSaved = total((goal) => goal.currentAmount);
  const averageProgress = goals.length
    ? goals.reduce((sum, goal) => sum + goal.progress, 0) / goals.length
    : 0;

  return {
    total: goals.length,
    active: countWithStatus("active"),
    completed: countWithStatus("completed"),
    isMixedCurrency,
    currency: goals[0]?.currency ?? DEFAULT_CURRENCY,
    totalTarget,
    totalSaved,
    totalRemaining: total((goal) => goal.remainingAmount),
    averageProgress,
    // Share of the combined target already saved. Amounts in different
    // currencies cannot be combined, so the per-goal average stands in.
    overallProgress: totalTarget > 0 ? Math.min(100, (totalSaved / totalTarget) * 100) : averageProgress,
  };
};
