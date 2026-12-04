import { subtractMoney } from "../../utils/money.js";

// `spent` comes from the server (current month); only presentation is added here.
export const enrichBudget = (budget) => {
  const spent = Number(budget.spent || 0);
  const limit = Number(budget.limit || 0);
  const remaining = subtractMoney(limit, spent);
  const percent = limit > 0 ? (spent / limit) * 100 : 0;

  let status = "safe";
  if (percent >= 90) status = "critical";
  else if (percent >= 70) status = "warning";

  return { ...budget, spent, remaining, percent, status };
};
