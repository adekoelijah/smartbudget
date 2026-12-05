import Budget from "../../models/Budget.js";
import { budgetKey, getBudgetsWithSpending } from "../../services/budgetSpendingService.js";
import { isValidAmount } from "../../utils/money.js";

const withSpending = async (userId, budget) => {
  const budgets = await getBudgetsWithSpending(userId);
  return budgets.find((item) => item.id === budget.id) || budget;
};

export const getBudgets = async (req, res) => {
  res.json(await getBudgetsWithSpending(req.user._id));
};

const MAX_TEXT = 60;

const reject = (res, status, code, message) => res.status(status).json({ success: false, code, message });

// Checks only the fields that were sent, and returns them cleaned.
const readFields = ({ name, limit, category }) => {
  const fields = {};

  if (name != null) {
    if (typeof name !== "string" || !name.trim() || name.trim().length > MAX_TEXT) {
      return { error: `Budget name must be 1 to ${MAX_TEXT} characters` };
    }
    fields.name = name.trim();
  }

  if (category != null) {
    if (typeof category !== "string" || category.trim().length > MAX_TEXT) {
      return { error: `Category must be at most ${MAX_TEXT} characters` };
    }
    if (category.trim()) fields.category = category.trim();
  }

  if (limit != null) {
    // Number("") is 0, so blank text has to be refused before converting.
    const parsed = typeof limit === "number" || (typeof limit === "string" && limit.trim()) ? Number(limit) : NaN;
    if (!isValidAmount(parsed, { allowZero: true })) {
      return { error: "Budget limit must be a non-negative number with at most 2 decimal places" };
    }
    fields.limit = parsed;
  }

  return { fields };
};

// Two budgets on one category would each count the same expenses.
const findClash = async (userId, budget) => {
  const others = await Budget.find({ user: userId, _id: { $ne: budget._id } });
  return others.find((other) => budgetKey(other) === budgetKey(budget));
};

const rejectClash = (res, clash) =>
  reject(res, 409, "DUPLICATE_BUDGET", `"${clash.name}" already tracks this category`);

export const createBudget = async (req, res) => {
  const { fields, error } = readFields(req.body);
  if (error) return reject(res, 400, "INVALID_BUDGET", error);
  if (!fields.name || fields.limit == null) {
    return reject(res, 400, "INVALID_BUDGET", "Name and limit are required");
  }

  const budget = new Budget({ ...fields, user: req.user._id });
  const clash = await findClash(req.user._id, budget);
  if (clash) return rejectClash(res, clash);

  await budget.save();
  res.status(201).json(await withSpending(req.user._id, budget));
};

export const updateBudget = async (req, res) => {
  const budget = await Budget.findOne({ _id: req.params.id, user: req.user._id });
  if (!budget) return reject(res, 404, "BUDGET_NOT_FOUND", "Budget not found");

  const { fields, error } = readFields(req.body);
  if (error) return reject(res, 400, "INVALID_BUDGET", error);

  const previousKey = budgetKey(budget);
  budget.set(fields);

  // Older duplicates can still be edited as long as they keep their category.
  if (budgetKey(budget) !== previousKey) {
    const clash = await findClash(req.user._id, budget);
    if (clash) return rejectClash(res, clash);
  }

  await budget.save();
  res.json(await withSpending(req.user._id, budget));
};

export const deleteBudget = async (req, res) => {
  const budget = await Budget.findOne({ _id: req.params.id, user: req.user._id });
  if (!budget) {
    return res.status(404).json({ message: "Budget not found" });
  }
  // Transactions are financial history and are kept.
  await budget.deleteOne();

  res.json({ message: "Budget deleted" });
};
