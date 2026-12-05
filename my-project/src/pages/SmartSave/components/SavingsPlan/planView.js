// Pure rules for the saving plans page. The monthly arithmetic is shared with
// the forecast, so the two pages cannot disagree.

import { fromMinor, sumMoney, toMinor } from "../../../../utils/money";
import { PER_MONTH, forecastGoal, planMonthlyAmount, toAmount } from "../SavingsForecast/forecast";

export const FREQUENCIES = Object.freeze([
  { id: "daily", label: "Daily" },
  { id: "weekly", label: "Weekly" },
  { id: "biweekly", label: "Every 2 weeks" },
  { id: "monthly", label: "Monthly" },
  { id: "quarterly", label: "Every 3 months" },
]);

export const WEEK_DAYS = Object.freeze(["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]);

export const STATUS_META = Object.freeze({
  draft: { label: "Draft", badge: "bg-slate-100 text-slate-600" },
  active: { label: "Active", badge: "bg-emerald-50 text-emerald-700" },
  paused: { label: "Paused", badge: "bg-amber-50 text-amber-800" },
  completed: { label: "Completed", badge: "bg-blue-50 text-blue-700" },
  cancelled: { label: "Cancelled", badge: "bg-slate-100 text-slate-500" },
  expired: { label: "Expired", badge: "bg-red-50 text-red-700" },
});

const OPEN = ["draft", "active", "paused"];

export const VIEWS = Object.freeze([
  { id: "current", label: "Current", statuses: OPEN },
  { id: "active", label: "Active", statuses: ["active"] },
  { id: "paused", label: "Paused", statuses: ["paused"] },
  { id: "drafts", label: "Drafts", statuses: ["draft"] },
  { id: "ended", label: "Ended", statuses: ["completed", "cancelled", "expired"] },
]);

export const readView = (params) => VIEWS.find(({ id }) => id === params.get("view")) ?? VIEWS[0];

export const inView = (plans, view) => plans.filter(({ status }) => view.statuses.includes(status));

export const isOpen = (plan) => OPEN.includes(plan.status);

const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

export const toGoalSummary = (goal) => ({
  id: String(goal._id),
  name: goal.name,
  status: goal.status,
  currency: goal.currency || "NGN",
  saved: toAmount(goal.currentAmount),
  target: toAmount(goal.targetAmount),
  targetDate: goal.targetDate,
});

const toPlan = (raw, goals) => {
  const contribution = raw.contribution ?? {};
  const goalId = String(raw.goal?._id ?? raw.goal ?? "");

  return {
    id: String(raw._id),
    name: raw.name,
    description: raw.description ?? "",
    status: raw.status,
    // null when the goal has since been deleted.
    goal: goals.get(goalId) ?? null,
    currency: raw.target?.currency || "NGN",
    frequency: contribution.frequency,
    amount: toAmount(contribution.amount),
    percentage: contribution.percentage ?? null,
    dayOfWeek: contribution.dayOfWeek ?? null,
    dayOfMonth: contribution.dayOfMonth ?? null,
  };
};

const ORDER = ["active", "draft", "paused", "completed", "expired", "cancelled"];

export const toPlans = (plans, goals) => {
  const byId = new Map(goals.map((goal) => [String(goal._id), toGoalSummary(goal)]));

  return plans
    .map((plan) => toPlan(plan, byId))
    .sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status));
};

// A goal can have one open plan, and a finished goal cannot take one.
export const goalsWithoutPlan = (goals, plans) => {
  const taken = new Set(plans.filter(isOpen).map(({ goal }) => goal?.id));

  return goals
    .filter(({ status }) => status === "active" || status === "paused")
    .map(toGoalSummary)
    .filter(({ id }) => !taken.has(id));
};

// Only fixed-amount plans on a standard schedule can have their schedule edited.
export const hasEditableSchedule = (plan) => plan.amount > 0 && FREQUENCIES.some(({ id }) => id === plan.frequency);

export const describeSchedule = ({ frequency, dayOfWeek, dayOfMonth }) => {
  const label = FREQUENCIES.find(({ id }) => id === frequency)?.label ?? "Custom schedule";

  if ((frequency === "weekly" || frequency === "biweekly") && dayOfWeek) return `${label} on ${capitalize(dayOfWeek)}`;
  if ((frequency === "monthly" || frequency === "quarterly") && dayOfMonth) return `${label} on day ${dayOfMonth}`;
  return label;
};

export const monthlyOf = ({ frequency, amount }) => planMonthlyAmount({ contribution: { frequency, amount } });

// The amount per payment that adds up to `monthly`, rounded up to the kobo.
export const amountFor = (frequency, monthly) => fromMinor(Math.ceil(toMinor(monthly) / PER_MONTH[frequency]));

// Does this plan get its goal there by the target date?
export const assessPlan = (plan, today) => {
  const { goal } = plan;
  if (!goal) return { kind: "no_goal" };

  const monthly = monthlyOf(plan);
  const result = forecastGoal(goal, monthly, today);
  const kinds = { complete: "reached", overdue: "overdue", on_track: "covers", behind: "short", no_pace: "unknown" };
  // Percentage and custom schedules have no fixed monthly figure.
  const kind = !monthly && !["complete", "overdue"].includes(result.status) ? "unknown" : kinds[result.status];

  return { kind, monthly, required: result.required, shortfall: result.shortfall, finishDay: result.finishDay };
};

// Money covers naira plans only, because amounts in other currencies cannot be added.
export const summarizePlans = (plans, today) => {
  const active = plans.filter(({ status }) => status === "active");

  return {
    active: active.length,
    drafts: plans.filter(({ status }) => status === "draft").length,
    monthly: sumMoney(active.filter(({ currency }) => currency === "NGN"), monthlyOf),
    otherCurrencies: active.filter(({ currency }) => currency !== "NGN").length,
    short: active.filter((plan) => ["short", "overdue"].includes(assessPlan(plan, today).kind)).length,
  };
};
