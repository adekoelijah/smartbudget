// Read-only savings insights. Pure functions: no database access.
//
// Every goal gets one headline (insights[0]) that states where it stands and
// what to do next, followed by any supporting observations.

import { fromMinor, subtractMoney, toMinor } from "../utils/money.js";
import { DEFAULT_TIMEZONE, safeTimezone } from "../utils/period.js";

const DAY_MS = 24 * 60 * 60 * 1000;

// A schedule is not judged until a goal is this old: early on, one late
// deposit looks like a large shortfall.
export const GRACE_DAYS = 14;
const STALE_DAYS = 45;
// Percentage points behind an even pace.
const BEHIND = 5;
const AT_RISK = 25;
const AHEAD = 10;
const MILESTONES = [25, 50, 75, 90];

export const STANDINGS = Object.freeze(["at_risk", "attention", "on_track", "completed"]);

const SEVERITY_RANK = Object.freeze({ critical: 3, warning: 2, info: 1, success: 0 });

// Decimal128 values stringify to their number.
const toAmount = (value) => {
  const number = Number(value?.toString() ?? 0);
  return Number.isFinite(number) && number > 0 ? number : 0;
};

// The calendar day, as UTC midnight. A date-only value already is one; any
// other instant is read in the user's timezone.
const dayOf = (value, timezone) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  if (date.getTime() % DAY_MS === 0) return date.getTime();

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: safeTimezone(timezone),
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
  return Date.parse(`${parts}T00:00:00Z`);
};

const formatDay = (day) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(day);

const formatMoney = (amount, currency) =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency }).format(amount);

const addMonths = (day, count) => {
  const date = new Date(day);
  const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + count + 1, 0));
  return Date.UTC(last.getUTCFullYear(), last.getUTCMonth(), Math.min(date.getUTCDate(), last.getUTCDate()));
};

// Monthly deposits that fit from today up to and including the target date.
const depositsLeft = (today, target) => {
  const from = new Date(today);
  const to = new Date(target);
  let months = (to.getUTCFullYear() - from.getUTCFullYear()) * 12 + (to.getUTCMonth() - from.getUTCMonth());
  if (addMonths(today, months) > target) months -= 1;
  return months + 1;
};

const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

const insight = (type, severity, title, message, recommendation = "") => ({
  type,
  severity,
  title,
  message,
  recommendation,
});

const measure = (goal, today, timezone) => {
  const targetAmount = toAmount(goal.targetAmount);
  const currentAmount = toAmount(goal.currentAmount);
  const remainingAmount = Math.max(0, subtractMoney(targetAmount, currentAmount));
  const start = dayOf(goal.startDate ?? goal.createdAt, timezone) ?? today;
  const target = dayOf(goal.targetDate, timezone);
  const completed = goal.status === "completed" || (targetAmount > 0 && remainingAmount === 0);
  const overdue = !completed && (goal.status === "expired" || (target !== null && target < today));

  const progress = targetAmount > 0 ? Math.min(100, (currentAmount / targetAmount) * 100) : 0;
  const expected =
    target === null ? null : target <= start ? 100 : Math.min(100, Math.max(0, ((today - start) / (target - start)) * 100));
  // Rounded up to the kobo so the deposits add up to at least the target.
  const requiredMonthly =
    completed || overdue || target === null
      ? null
      : fromMinor(Math.ceil(toMinor(remainingAmount) / depositsLeft(today, target)));

  return {
    targetAmount,
    currentAmount,
    remainingAmount,
    progressPercentage: completed ? 100 : Math.floor(progress * 10) / 10,
    expectedPercentage: completed || expected === null ? null : Math.floor(expected * 10) / 10,
    requiredMonthly,
    age: Math.max(0, Math.round((today - start) / DAY_MS)),
    target,
    completed,
    overdue,
  };
};

const headline = (goal, facts, currency) => {
  const money = (amount) => formatMoney(amount, currency);
  const { currentAmount, targetAmount, remainingAmount, progressPercentage, expectedPercentage, requiredMonthly, age, target } = facts;
  const saveMonthly =
    requiredMonthly === null ? "" : `Save about ${money(requiredMonthly)} a month to finish by ${formatDay(target)}.`;
  const result = (standing, priority, item) => ({ standing, priority, item });

  if (facts.completed) {
    return result("completed", 10, insight("completion", "success", "Goal reached",
      `You saved the full ${money(targetAmount)}.`,
      "Point the same monthly amount at your next goal."));
  }

  if (facts.overdue) {
    return result("at_risk", 100, insight("risk", "critical", "Target date has passed",
      `${money(remainingAmount)} is still to be saved${target === null ? "" : `; the date was ${formatDay(target)}`}.`,
      "Choose a new target date, or top up the remaining amount."));
  }

  if (goal.status === "paused") {
    return result("attention", 55, insight("recommendation", "warning", "Goal is paused",
      `You have saved ${money(currentAmount)} of ${money(targetAmount)}.`,
      "Resume the goal when your cash flow allows."));
  }

  if (age < GRACE_DAYS || expectedPercentage === null) {
    return result("on_track", 20, insight("health", "info", "Just getting started",
      `You have saved ${money(currentAmount)} of ${money(targetAmount)}.`,
      saveMonthly));
  }

  const gap = expectedPercentage - progressPercentage;
  const evenPace = money(fromMinor(Math.round(toMinor(targetAmount) * (expectedPercentage / 100))));
  const comparison = `You have saved ${money(currentAmount)}. An even pace would put you at ${evenPace} by now.`;

  if (currentAmount === 0) {
    return result("at_risk", 90, insight("risk", gap > AT_RISK ? "critical" : "warning", "Nothing saved yet",
      `This goal started ${plural(age, "day")} ago and has no money in it.`,
      saveMonthly));
  }

  if (gap > AT_RISK) {
    return result("at_risk", 80 + Math.min(9, gap / 10), insight("risk", "critical", "Well behind schedule", comparison, saveMonthly));
  }

  if (gap > BEHIND) {
    return result("attention", 60 + gap / 10, insight("risk", "warning", "Behind schedule", comparison, saveMonthly));
  }

  return result("on_track", 30, insight("health", "success", -gap >= AHEAD ? "Ahead of schedule" : "On schedule",
    comparison, saveMonthly));
};

const observations = (goal, facts, stats, today, timezone) => {
  if (facts.completed) return [];

  const items = [];
  const lastDay = dayOf(stats.lastCompletedAt, timezone);
  const quietDays = lastDay === null ? null : Math.round((today - lastDay) / DAY_MS);

  if (goal.status === "active" && quietDays !== null && quietDays >= STALE_DAYS) {
    items.push(insight("contribution", "warning", "No recent saves",
      `Your last completed save was ${plural(quietDays, "day")} ago, on ${formatDay(lastDay)}.`,
      "Add a save, or set up a plan so it happens on a schedule."));
  } else if (stats.count > 0) {
    items.push(insight("contribution", "info", "Saving history",
      `${plural(stats.count, "completed save")}, the latest on ${formatDay(lastDay ?? today)}.`));
  }

  const milestone = MILESTONES.findLast((mark) => facts.progressPercentage >= mark);
  if (milestone) {
    items.push(insight("milestone", "success", `${milestone}% milestone passed`,
      `${formatMoney(facts.remainingAmount, goal.currency || "NGN")} to go.`));
  }

  return items.sort((a, b) => SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity]);
};

export const analyzeGoal = ({ goal, stats = { count: 0 }, asOfDate = new Date(), timezone = DEFAULT_TIMEZONE }) => {
  const today = dayOf(asOfDate, timezone);
  const currency = goal.currency || "NGN";
  const facts = measure(goal, today, timezone);
  const { standing, priority, item } = headline(goal, facts, currency);
  const id = String(goal._id ?? goal.id);

  const insights = [item, ...observations(goal, facts, stats, today, timezone)].map((entry, index) => ({
    ...entry,
    id: `${id}:${index}`,
    goalId: id,
    goalName: goal.name,
    currency,
    priority: index === 0 ? Math.round(priority) : SEVERITY_RANK[entry.severity] * 10,
  }));

  return {
    goal: {
      id,
      name: goal.name,
      currency,
      status: goal.status || "active",
      targetDate: facts.target === null ? null : new Date(facts.target).toISOString().slice(0, 10),
    },
    standing,
    snapshot: {
      targetAmount: facts.targetAmount,
      currentAmount: facts.currentAmount,
      remainingAmount: facts.remainingAmount,
      progressPercentage: facts.progressPercentage,
      expectedPercentage: facts.age < GRACE_DAYS || goal.status === "paused" ? null : facts.expectedPercentage,
      requiredMonthly: facts.requiredMonthly,
    },
    insights,
  };
};

export const summarizeInsights = (insights = []) => {
  const summary = { total: insights.length };
  for (const { type, severity } of insights) {
    summary[type] = (summary[type] ?? 0) + 1;
    summary[severity] = (summary[severity] ?? 0) + 1;
  }
  return summary;
};

// Cancelled goals are left out. Goals and insights come most urgent first.
export const buildDashboardInsights = ({ goals = [], statsByGoal = new Map(), asOfDate, timezone }) => {
  const results = goals
    .filter((goal) => goal.status !== "cancelled")
    .map((goal) =>
      analyzeGoal({ goal, stats: statsByGoal.get(String(goal._id ?? goal.id)), asOfDate, timezone }),
    )
    .sort((a, b) => b.insights[0].priority - a.insights[0].priority);

  const count = (test) => results.filter(test).length;

  return {
    summary: {
      totalGoals: results.length,
      activeGoals: count(({ goal }) => goal.status === "active"),
      completedGoals: count(({ standing }) => standing === "completed"),
      atRiskGoals: count(({ standing }) => standing === "at_risk"),
      goalsWithRisk: count(({ standing }) => standing === "at_risk" || standing === "attention"),
    },
    insights: results.flatMap(({ insights }) => insights).sort((a, b) => b.priority - a.priority),
    goals: results,
  };
};
