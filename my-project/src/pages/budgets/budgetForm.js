import { MAX_AMOUNT, parseAmount } from "../../utils/amountInput.js";
import { budgetKey, categoryOf, normalizeName } from "./budgetView.js";

export const TEXT_LIMIT = 60;

export const initialBudgetForm = (budget, category = "") => {
  if (!budget) return { category, name: "", limit: "" };

  const tracked = categoryOf(budget);
  // A name that only repeats the category is left blank, so it follows the category.
  return { category: tracked, name: budget.name === tracked ? "" : budget.name, limit: String(budget.limit) };
};

export const validateBudget = (form, budgets, editing) => {
  const errors = {};
  const category = form.category.trim();
  const limit = parseAmount(form.limit);
  const key = normalizeName(category);

  if (!category) errors.category = "Choose or type a category.";
  else if (category.length > TEXT_LIMIT) errors.category = `Keep the category under ${TEXT_LIMIT} characters.`;
  else if (key === "expense") errors.category = "Name a specific category, such as Food.";
  else if (!editing || key !== budgetKey(editing)) {
    const clash = budgets.find((item) => item._id !== editing?._id && budgetKey(item) === key);
    if (clash) errors.category = `"${clash.name}" already tracks this category.`;
  }

  if (!(limit > 0)) errors.limit = "Enter an amount above zero, with at most 2 decimal places.";
  else if (limit > MAX_AMOUNT) errors.limit = "That amount is too large.";

  if (form.name.trim().length > TEXT_LIMIT) errors.name = `Keep the name under ${TEXT_LIMIT} characters.`;

  return errors;
};

export const toBudgetPayload = (form) => ({
  name: form.name.trim() || form.category.trim(),
  category: form.category.trim(),
  limit: parseAmount(form.limit),
});
