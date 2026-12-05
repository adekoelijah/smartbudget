// Pure rules for the savings strategies page. A strategy is a way of choosing a
// monthly amount; saving it is the job of a saving plan.

import { fromMinor, toMinor } from "../../../../utils/money";
import { kindOf } from "../../../../utils/transactions";
import { toAmount } from "../SavingsForecast/forecast";
import { assessPlan } from "../SavingsPlan/planView";

const WINDOW_MONTHS = 3;

const monthIndex = (date) => date.getUTCFullYear() * 12 + date.getUTCMonth();

// Averages over the last full months, so a half-finished month cannot skew them.
// Months before the first transaction are not counted. null without history.
export const monthlyHistory = (transactions, today) => {
  const end = today.y * 12 + today.m;
  const dated = transactions
    .map((item) => ({ type: kindOf(item), minor: toMinor(toAmount(item.amount)), month: monthIndex(new Date(item.date)) }))
    .filter(({ month }) => month < end);
  if (dated.length === 0) return null;

  const first = dated.reduce((lowest, { month }) => Math.min(lowest, month), end);
  const from = Math.max(end - WINDOW_MONTHS, first);
  const recent = dated.filter(({ month }) => month >= from);
  if (recent.length === 0) return null;

  const months = end - from;
  const expenses = recent.filter(({ type }) => type === "expense").map(({ minor }) => minor);
  const spent = expenses.reduce((sum, minor) => sum + minor, 0);
  const earned = recent.filter(({ type }) => type === "income").reduce((sum, { minor }) => sum + minor, 0);

  return {
    months,
    income: fromMinor(Math.floor(earned / months)),
    expense: fromMinor(Math.floor(spent / months)),
    surplus: fromMinor(Math.max(0, Math.floor((earned - spent) / months))),
    expenses,
  };
};

const share = (amount, percent) => fromMinor(Math.floor((toMinor(amount) * percent) / 100));

const roundUps = ({ expenses, months }, step) => {
  const unit = toMinor(step);
  const total = expenses.reduce((sum, minor) => sum + ((unit - (minor % unit)) % unit), 0);
  return fromMinor(Math.floor(total / months));
};

const percentages = (values) => values.map((value) => ({ value, label: `${value}%` }));

export const STRATEGIES = Object.freeze([
  {
    id: "on_time",
    title: "Finish on time",
    summary: "Save exactly what your goal needs to be complete by its target date.",
    needsHistory: false,
  },
  {
    id: "income",
    title: "Share of income",
    summary: "Put aside a fixed share of what you usually earn each month.",
    choiceLabel: "Share of income",
    choices: percentages([5, 10, 20]),
    initial: 10,
    needsHistory: true,
    amount: (history, percent) => share(history.income, percent),
    empty: "No income is recorded in this period.",
  },
  {
    id: "surplus",
    title: "Share of what is left",
    summary: "Save part of what remains after your usual spending.",
    choiceLabel: "Share of money left over",
    choices: percentages([25, 50, 75]),
    initial: 50,
    needsHistory: true,
    amount: (history, percent) => share(history.surplus, percent),
    empty: "Your spending used up your income in this period.",
  },
  {
    id: "round_up",
    title: "Round-ups",
    summary: "Round each expense up and save the difference as one monthly amount.",
    choiceLabel: "Round each expense up to",
    choices: [100, 500, 1000].map((value) => ({ value, label: `₦${value.toLocaleString("en-NG")}` })),
    initial: 500,
    needsHistory: true,
    amount: roundUps,
    empty: "Your recorded expenses leave nothing to round up.",
  },
]);

const unavailable = (reason) => ({ monthly: 0, reason });

// The monthly amount a strategy suggests, and what that means for the goal.
export const suggest = (strategy, choice, { goal, history, today }) => {
  let monthly;

  if (!strategy.needsHistory) {
    if (!goal) return unavailable("Choose a goal to see what it needs.");
    const { required, kind } = assessPlan({ goal, frequency: "monthly", amount: 0 }, today);
    if (kind === "overdue") return unavailable("The target date has passed. Choose a new date on the goals page.");
    if (!required) return unavailable("Add a target date to this goal to use this strategy.");
    monthly = required;
  } else {
    if (goal && goal.currency !== "NGN") return unavailable("This estimate uses naira transactions, so it only fits naira goals.");
    if (!history) return unavailable("Record at least one earlier month of transactions to see this estimate.");
    monthly = strategy.amount(history, choice);
    if (!monthly) return unavailable(strategy.empty);
  }

  return {
    monthly,
    assessment: goal ? assessPlan({ goal, frequency: "monthly", amount: monthly }, today) : null,
    stretch: Boolean(history && (!goal || goal.currency === "NGN") && toMinor(monthly) > toMinor(history.surplus)),
  };
};

export const planLink = (goalId, monthly, day) =>
  `/app/smart-save/plans?${new URLSearchParams({ goal: goalId, amount: String(monthly), ...(day ? { day: String(day) } : {}) })}`;
