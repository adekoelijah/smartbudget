// How much a user can usually set aside each month: income minus spending over
// their last complete calendar months. Used only to judge whether a goal is
// affordable. Nothing here moves or reserves money.

import Transaction from "../models/Transaction.js";
import { fromMinor, toMinor } from "../utils/money.js";
import { monthKey, monthSearchRange, previousMonthKey } from "../utils/period.js";
import { getUserTimezone } from "./budgetSpendingService.js";

export const MAX_MONTHS = 6;
const TOP_CATEGORIES = 5;

// Money moved to or from savings is neither earned nor spent, and refunds are
// not earnings. The data does not mark transfers between a user's own accounts.
const isCounted = ({ type, category }) => {
  const name = String(category ?? "").trim().toLowerCase();
  return name !== "savings" && !(type === "income" && name === "refund");
};

// "high" needs the full window, "medium" three months, anything less is thin.
export const confidenceFor = (months) => (months >= MAX_MONTHS ? "high" : months >= 3 ? "medium" : "low");

// Pure so it can be tested without a database. `rows` are transactions;
// `keys` the complete months to read, newest first.
export const summariseMonths = (rows, keys, timezone) => {
  const wanted = new Set(keys);
  const months = new Map();
  const categories = new Map();

  for (const row of rows) {
    const key = monthKey(row.date, timezone);
    if (!wanted.has(key) || !isCounted(row)) continue;

    const month = months.get(key) ?? { income: 0, spending: 0 };
    const amount = toMinor(row.amount);

    if (row.type === "income") month.income += amount;
    else {
      month.spending += amount;
      const name = String(row.category || "Other").trim() || "Other";
      categories.set(name, (categories.get(name) ?? 0) + amount);
    }
    months.set(key, month);
  }

  // Months with no transactions at all are gaps in the data, not zero-surplus months.
  const used = [...months.values()];
  const count = used.length;
  const surplus = used.reduce((total, month) => total + month.income - month.spending, 0);
  const average = (minor) => (count ? fromMinor(Math.round(minor / count)) : 0);

  return {
    monthsUsed: count,
    confidence: confidenceFor(count),
    averageSurplus: count ? average(surplus) : null,
    averageIncome: count ? average(used.reduce((total, month) => total + month.income, 0)) : null,
    averageSpending: count ? average(used.reduce((total, month) => total + month.spending, 0)) : null,
    topCategories: [...categories.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, TOP_CATEGORIES)
      .map(([category, minor]) => ({ category, monthlyAverage: average(minor) })),
  };
};

export const getMonthlySurplus = async (userId, { now = new Date() } = {}) => {
  const timezone = await getUserTimezone(userId);

  const keys = [];
  let key = previousMonthKey(monthKey(now, timezone));
  for (let index = 0; index < MAX_MONTHS; index += 1) {
    keys.push(key);
    key = previousMonthKey(key);
  }

  // The search range is padded for time zones; summariseMonths trims it exactly.
  const range = { $gte: monthSearchRange(keys.at(-1)).$gte, $lt: monthSearchRange(keys[0]).$lt };
  const rows = await Transaction.find({ user: userId, date: range }).select("amount category type date").lean();

  return { ...summariseMonths(rows, keys, timezone), currency: "NGN", window: MAX_MONTHS };
};
