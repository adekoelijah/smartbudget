// Pure presentation rules for the savings goals page. Goals arrive already
// normalized by useSavingsGoals.

import { subtractMoney, sumMoney } from "../../../../utils/money";
import { formatSavingsCurrency } from "../../../../utils/smartSave/savingsFormatters";
import { localDay, requiredMonthly, toAmount } from "../SavingsForecast/forecast";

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

// Cancelled and expired goals are no longer being saved for, so they are left
// out of the summary.
const isClosed = (goal) => goal.status === "cancelled" || goal.status === "expired";

export const summarizeGoals = (allGoals) => {
  const goals = allGoals.filter((goal) => !isClosed(goal));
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
    excluded: allGoals.length - goals.length,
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

export const CATEGORIES = Object.freeze(
  [
    "personal", "emergency", "rent", "housing", "education", "healthcare", "transportation", "business",
    "investment", "travel", "wedding", "family", "technology", "debt", "retirement", "other",
  ].map((id) => ({ id, label: id[0].toUpperCase() + id.slice(1) }))
);

export const PRIORITIES = Object.freeze([
  { id: "low", label: "Low" },
  { id: "medium", label: "Medium" },
  { id: "high", label: "High" },
  { id: "critical", label: "Critical" },
]);

export const categoryLabel = (id) => CATEGORIES.find((category) => category.id === id)?.label ?? "Other";

// One predictable shape for a goal as the API sends it.
export const toGoal = (raw) => {
  const targetAmount = toAmount(raw.targetAmount);
  const currentAmount = toAmount(raw.currentAmount);

  return {
    id: String(raw._id ?? raw.id),
    name: raw.name,
    description: raw.description ?? "",
    category: raw.category ?? "other",
    priority: raw.priority ?? "medium",
    status: raw.status ?? "active",
    currency: raw.currency || "NGN",
    targetAmount,
    currentAmount,
    remainingAmount: Math.max(subtractMoney(targetAmount, currentAmount), 0),
    progress: targetAmount > 0 ? Math.min(100, (currentAmount / targetAmount) * 100) : 0,
    targetDate: raw.targetDate ?? null,
    createdAt: raw.createdAt ?? null,
    plannedAmount: toAmount(raw.plannedContributionAmount),
    frequency: raw.contributionFrequency || "monthly",
  };
};

// What must be saved each month to finish on time, or null when not useful.
export const neededPerMonth = (goal, now = new Date()) => {
  if (goal.status !== "active" && goal.status !== "paused") return null;
  if (goal.remainingAmount <= 0) return null;

  return requiredMonthly(
    { target: goal.targetAmount, saved: goal.currentAmount, targetDate: goal.targetDate },
    localDay(now)
  );
};

const PRIORITY_RANK = { critical: 0, high: 1, medium: 2, low: 3 };
const dateRank = (goal) => Date.parse(goal.targetDate) || Number.MAX_SAFE_INTEGER;

export const SORTS = Object.freeze([
  { id: "date", label: "Target date", compare: (a, b) => dateRank(a) - dateRank(b) },
  {
    id: "priority",
    label: "Priority",
    compare: (a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || dateRank(a) - dateRank(b),
  },
  { id: "progress", label: "Closest to done", compare: (a, b) => b.progress - a.progress },
]);

export const findGoals = (goals, { query = "", sort = "date" } = {}) => {
  const text = query.trim().toLowerCase();
  const { compare } = SORTS.find((option) => option.id === sort) ?? SORTS[0];

  return goals
    .filter((goal) => `${goal.name} ${goal.description} ${categoryLabel(goal.category)}`.toLowerCase().includes(text))
    .sort(compare);
};

// Where the spare-money figure comes from, said plainly.
export const describeSurplusBasis = (surplus) => {
  if (!surplus || surplus.monthsUsed === 0) return "No bank statement months yet";

  const months = `${surplus.monthsUsed} ${surplus.monthsUsed === 1 ? "month" : "months"}`;
  return `Based on ${months} of statements${surplus.confidence === "low" ? ", so treat it as a rough guide" : ""}`;
};

// Whole amounts drop the ".00" so figures are easier to scan.
export const makeMoney = (currency) => (value) =>
  formatSavingsCurrency(value, { currency, minimumFractionDigits: Number.isInteger(value) ? 0 : 2 });
