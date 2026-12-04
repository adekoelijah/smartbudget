import Transaction from "../models/Transaction.js";
import { fromMinor, toMinor } from "../utils/money.js";
import { monthKey, monthLabel } from "../utils/period.js";
import { getUserTimezone } from "./budgetSpendingService.js";

export const buildAnalytics = async (userId) => {
  const [transactions, timezone] = await Promise.all([
    Transaction.find({ user: userId }).select("amount type category date").lean(),
    getUserTimezone(userId),
  ]);

  // All accumulation is in minor units; converted once on the way out.
  let income = 0;
  let expense = 0;
  const months = new Map();
  const categories = new Map();

  for (const t of transactions) {
    const amount = toMinor(t.amount);
    const key = monthKey(t.date, timezone);
    if (!months.has(key)) months.set(key, { income: 0, expense: 0 });

    if (t.type === "income") {
      income += amount;
      months.get(key).income += amount;
    } else {
      expense += amount;
      months.get(key).expense += amount;
      categories.set(t.category, (categories.get(t.category) || 0) + amount);
    }
  }

  return {
    summary: {
      totalIncome: fromMinor(income),
      totalExpense: fromMinor(expense),
      balance: fromMinor(income - expense),
    },
    monthly: [...months.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, totals]) => ({
        month: monthLabel(key),
        income: fromMinor(totals.income),
        expense: fromMinor(totals.expense),
      })),
    categories: [...categories.entries()].map(([name, value]) => ({ name, value: fromMinor(value) })),
  };
};
