// Turns an analysis into a monthly saving amount and where to put it. It only
// suggests; a saving plan records what the user decides.

import { fromMinor, toMinor } from "../../../../utils/money.js";
import { naira } from "../../../../utils/naira.js";
import { requiredMonthly, toAmount } from "../SavingsForecast/forecast.js";
import { assessPlan, toGoalSummary } from "../SavingsPlan/planView.js";
import { planLink } from "../SavingsStrategies/strategyView.js";

export const OPTIONS = Object.freeze([
  { id: "careful", label: "Careful", share: 30 },
  { id: "balanced", label: "Balanced", share: 50 },
  { id: "ambitious", label: "Ambitious", share: 70 },
]);

const ESSENTIAL = ["Rent", "Food", "Transport", "Utilities", "Bills", "Health", "Education"];
const FLEXIBLE = ["Shopping", "Entertainment", "Food", "Other"];
const PRIORITY = ["critical", "high", "medium", "low"];

// Round figures are easier to keep to, and rounding down never overcommits.
const roundDown = (minor) => {
  const step = minor >= 200_000 ? 50_000 : 10_000;
  return Math.floor(Math.max(0, minor) / step) * step;
};

const isSteady = ({ basis, variability }) => basis.full && basis.months >= 3 && variability.income <= 0.15 && variability.expense <= 0.25;

// Flexible spending where a small cut is worth the effort.
export const findCuts = (categories) =>
  categories
    .filter(({ category, monthly }) => FLEXIBLE.includes(category) && monthly > 0)
    .slice(0, 3)
    .map(({ category, monthly }) => ({ category, monthly, frees: fromMinor(Math.floor(toMinor(monthly) / 10)) }));

// The usual payday, from the largest income that repeats.
const paydayOf = ({ recurring }) => {
  const pay = recurring.find(({ kind }) => kind === "income");
  return pay ? Math.min(pay.day + 1, 28) : null;
};

export const advise = (analysis) => {
  if (!analysis?.enough) return { status: "short_history" };

  const { typical, forecast, categories } = analysis;
  const base = { cuts: findCuts(categories), payday: paydayOf(analysis) };
  if (!typical.income) return { ...base, status: "no_income" };

  // The lower of what usually happens and what is expected next.
  const spare = Math.min(toMinor(typical.surplus), toMinor(forecast.surplus));
  const options = OPTIONS.map((option) => ({ ...option, amount: fromMinor(roundDown(Math.floor((spare * option.share) / 100))) }));

  if (!options[0].amount) {
    return { ...base, status: "no_surplus", gap: fromMinor(Math.max(0, toMinor(forecast.expense) - toMinor(forecast.income))) };
  }

  const steady = isSteady(analysis);
  const essential = categories.filter(({ category }) => ESSENTIAL.includes(category)).reduce((total, { monthly }) => total + toMinor(monthly), 0);

  return {
    ...base,
    status: "ready",
    // Whole naira: kobo would suggest a precision an estimate does not have.
    spare: fromMinor(Math.floor(spare / 100) * 100),
    options,
    recommended: steady ? "balanced" : "careful",
    reason: steady
      ? "Your income and spending have been steady, so saving half of what is left is realistic."
      : "Your history is short or changes from month to month, so this leaves more room for surprises.",
    steady,
    // Spending that is hard to skip, else everything, so the buffer is never zero.
    essential: fromMinor(Math.round(essential || toMinor(typical.expense))),
  };
};

// The emergency fund the user saved a plan for, else a suggested one.
const emergencyOf = (advice, saved) => {
  const months = saved?.plan.targetMonths ?? (advice.steady ? 3 : 6);
  const essential = saved?.plan.monthlyEssentialExpenses ?? advice.essential;
  const current = toMinor(saved?.plan.currentFund ?? 0);
  const target = toMinor(essential) * months;
  return { months, essential: toMinor(essential), current, target, remaining: Math.max(0, target - current), saved: Boolean(saved) };
};

const openGoals = (goals, today) =>
  goals
    .filter((goal) => goal.status === "active" && (goal.currency || "NGN") === "NGN")
    .map((goal) => ({ ...toGoalSummary(goal), priority: goal.priority, needed: toMinor(toAmount(goal.targetAmount)) - toMinor(toAmount(goal.currentAmount)) }))
    .filter((goal) => goal.needed > 0)
    .map((goal) => ({ ...goal, required: toMinor(requiredMonthly(goal, today) ?? 0) }))
    .sort((a, b) => {
      const rank = (goal) => (PRIORITY.indexOf(goal.priority) + 1 || PRIORITY.length);
      return rank(a) - rank(b) || String(a.targetDate || "9999").localeCompare(String(b.targetDate || "9999"));
    });

// Splits a monthly amount: a safety buffer first, then goals by priority.
export const allocate = (monthly, advice, { goals, emergencyFund, today }) => {
  const total = toMinor(monthly);
  const fund = emergencyOf(advice, emergencyFund);
  const open = openGoals(goals, today);

  // Less than one month covered is urgent enough to take most of the money.
  const share = !open.length ? 100 : fund.current < fund.essential ? 70 : 40;
  let buffer = Math.min(fund.remaining, Math.round((total * share) / 100));
  let left = total - buffer;

  const amounts = open.map((goal) => {
    const amount = Math.min(left, goal.required || 0, goal.needed);
    left -= amount;
    return amount;
  });

  // What is left finishes the buffer sooner, then goes to goals in order.
  const extra = Math.min(left, fund.remaining - buffer);
  buffer += extra;
  left -= extra;
  open.forEach((goal, index) => {
    const more = Math.min(left, goal.needed - amounts[index]);
    amounts[index] += more;
    left -= more;
  });

  return {
    emergency: {
      amount: fromMinor(buffer),
      target: fromMinor(fund.target),
      current: fromMinor(fund.current),
      months: fund.months,
      saved: fund.saved,
      funded: fund.remaining === 0,
      monthsToTarget: buffer ? Math.ceil(fund.remaining / buffer) : null,
    },
    goals: open.map((goal, index) => {
      const amount = fromMinor(amounts[index]);
      return {
        id: goal.id,
        name: goal.name,
        amount,
        required: goal.required ? fromMinor(goal.required) : null,
        assessment: assessPlan({ goal, frequency: "monthly", amount }, today),
        link: amount ? planLink(goal.id, amount, advice.payday) : null,
      };
    }),
    unassigned: fromMinor(left),
  };
};

export const describeAssessment = ({ amount, required, assessment }) => {
  if (!amount) return "Nothing left for this goal at this amount.";
  if (assessment.kind === "covers") return required ? "Reaches the target date." : "Add a target date to check the timing.";
  if (assessment.kind === "overdue") return "The target date has passed.";
  if (assessment.kind === "short") return `Needs ${naira(required)} a month to finish on time.`;
  return "Add a target date to check the timing.";
};
