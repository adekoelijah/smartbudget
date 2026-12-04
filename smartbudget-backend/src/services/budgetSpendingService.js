// The single definition of how much has been spent against a budget: expense
// transactions in the current calendar month whose category matches it.
import Budget from "../models/Budget.js";
import Preference from "../models/Preference.js";
import Transaction from "../models/Transaction.js";
import { fromMinor, toMinor } from "../utils/money.js";
import { monthKey, monthSearchRange, safeTimezone } from "../utils/period.js";

// Value stored on budgets created without a category.
const NO_CATEGORY = "expense";

const normalize = (value) => String(value || "").trim().toLowerCase();

// Budgets without a category of their own are matched by name.
export const budgetKey = (budget) => {
  const category = normalize(budget.category);
  return category && category !== NO_CATEGORY ? category : normalize(budget.name);
};

export const getUserTimezone = async (userId) => {
  const preference = await Preference.findOne({ user: userId }).select("regional.timezone").lean();
  return safeTimezone(preference?.regional?.timezone);
};

export const getBudgetsWithSpending = async (userId, { now = new Date() } = {}) => {
  const [budgets, timezone] = await Promise.all([
    Budget.find({ user: userId }).sort({ createdAt: -1 }),
    getUserTimezone(userId),
  ]);
  if (budgets.length === 0) return budgets;

  const currentMonth = monthKey(now, timezone);
  const expenses = await Transaction.find({
    user: userId,
    type: "expense",
    date: monthSearchRange(currentMonth),
  })
    .select("amount category date")
    .lean();

  const totals = new Map();
  for (const expense of expenses) {
    if (monthKey(expense.date, timezone) !== currentMonth) continue;
    const key = normalize(expense.category);
    totals.set(key, (totals.get(key) || 0) + toMinor(expense.amount));
  }

  for (const budget of budgets) {
    budget.spent = fromMinor(totals.get(budgetKey(budget)) || 0);
  }
  return budgets;
};

export const recalculateBudgets = async (userId) => {
  const budgets = await getBudgetsWithSpending(userId);
  if (budgets.length > 0) {
    await Budget.bulkWrite(
      budgets.map((budget) => ({
        updateOne: {
          filter: { _id: budget._id, user: userId },
          update: { $set: { spent: budget.spent } },
        },
      })),
    );
  }
  return budgets;
};
