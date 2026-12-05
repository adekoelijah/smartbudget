// Budget figures, shared by the budgets page and the dashboard.
import { previousMonthKey } from "../../utils/dates.js";
import { fromMinor, subtractMoney, sumMoney, toMinor } from "../../utils/money.js";

// Stored on budgets that were created without a category.
const NO_CATEGORY = "expense";

export const normalizeName = (value) => String(value || "").trim().toLowerCase();

// Mirrors budgetKey on the server: which expense category a budget counts.
export const budgetKey = (budget) => {
  const category = normalizeName(budget.category);
  return category && category !== NO_CATEGORY ? category : normalizeName(budget.name);
};

export const categoryOf = (budget) =>
  normalizeName(budget.category) && normalizeName(budget.category) !== NO_CATEGORY ? budget.category.trim() : budget.name;

// `spent` comes from the server (current month); only presentation is added here.
export const enrichBudget = (budget) => {
  const spent = Number(budget.spent || 0);
  const limit = Number(budget.limit || 0);
  const percent = limit > 0 ? (spent / limit) * 100 : 0;
  const over = toMinor(spent) > toMinor(limit);

  let status = "safe";
  if (over || percent >= 90) status = "critical";
  else if (percent >= 70) status = "warning";

  let label = "On track";
  if (over) label = "Over budget";
  else if (percent >= 100) label = "Fully spent";
  else if (percent >= 90) label = "Almost spent";
  else if (percent >= 70) label = "Watch";

  // Rounded away from 100 so the number never contradicts the label.
  const exact = limit > 0 ? (toMinor(spent) * 100) / toMinor(limit) : 0;
  const shownPercent = over ? Math.ceil(exact) : Math.floor(exact);

  return { ...budget, spent, limit, remaining: subtractMoney(limit, spent), percent, shownPercent, over, status, label };
};

export const budgetOverview = (budgets) => {
  const items = (Array.isArray(budgets) ? budgets : [])
    .map(enrichBudget)
    .sort((a, b) => Number(b.over) - Number(a.over) || b.percent - a.percent || a.name.localeCompare(b.name));

  // Budgets sharing a category each report the same expenses; count them once.
  const byKey = new Map(items.map((item) => [budgetKey(item), item]));
  const limit = sumMoney(items, (item) => item.limit);
  const spent = sumMoney([...byKey.values()], (item) => item.spent);
  const over = items.filter((item) => item.over);

  return {
    items,
    limit,
    spent,
    remaining: subtractMoney(limit, spent),
    percent: limit > 0 ? (spent / limit) * 100 : 0,
    over: over.length,
    overAmount: sumMoney(over, (item) => -item.remaining),
    near: items.filter((item) => !item.over && item.percent >= 90).length,
    duplicated: items.filter((item) => items.some((other) => other !== item && budgetKey(other) === budgetKey(item))),
  };
};

const count = (number) => `${number} ${number === 1 ? "budget" : "budgets"}`;

export const headline = ({ items, over, near }) => {
  if (items.length === 0) return { tone: "safe", text: "No budgets yet" };
  if (over > 0) return { tone: "critical", text: `${count(over)} over the limit` };
  if (near > 0) return { tone: "warning", text: `${count(near)} close to the limit` };
  return { tone: "safe", text: "All within their limits" };
};

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// `today` is a local "YYYY-MM-DD". Days left includes today.
export const monthPace = (today) => {
  const [year, month, day] = today.split("-").map(Number);
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return { name: `${MONTHS[month - 1]} ${year}`, day, days, left: days - day + 1, elapsed: (day / days) * 100 };
};

// Rounded down, so following it never overspends.
export const dailyAllowance = (remaining, daysLeft) =>
  remaining > 0 && daysLeft > 0 ? fromMinor(Math.floor(toMinor(remaining) / daysLeft)) : 0;

export const expensesInMonth = (transactions, month) =>
  transactions.filter((item) => item.type === "expense" && item.day.startsWith(month));

export const expensesFor = (budget, expenses) =>
  expenses
    .filter((item) => normalizeName(item.category) === budgetKey(budget))
    .sort((a, b) => b.day.localeCompare(a.day) || b.createdAt.localeCompare(a.createdAt));

const capitalise = (text) => text.charAt(0).toUpperCase() + text.slice(1);

export const unbudgeted = (expenses, budgets) => {
  const covered = new Set(budgets.map(budgetKey));
  const groups = new Map();

  for (const item of expenses) {
    const key = normalizeName(item.category);
    if (covered.has(key)) continue;
    const group = groups.get(key) ?? { key, category: capitalise(item.category), items: [] };
    group.items.push(item);
    groups.set(key, group);
  }

  return [...groups.values()]
    .map(({ key, category, items }) => ({ key, category, count: items.length, amount: sumMoney(items, (item) => item.amount) }))
    .sort((a, b) => b.amount - a.amount);
};

export const categorySuggestions = (transactions, defaults) => {
  const names = new Map(defaults.map((name) => [normalizeName(name), name]));
  for (const item of transactions) {
    const key = normalizeName(item.category);
    if (item.type === "expense" && !names.has(key)) names.set(key, capitalise(item.category));
  }
  return [...names.values()].sort((a, b) => a.localeCompare(b));
};

// What was spent in a category, to help choose a limit.
export const categoryHistory = (transactions, category, today) => {
  const total = (month) => {
    const matches = expensesInMonth(transactions, month).filter((item) => normalizeName(item.category) === normalizeName(category));
    return sumMoney(matches, (item) => item.amount);
  };
  const [year, month, day] = today.split("-").map(Number);

  return { thisMonth: total(today.slice(0, 7)), lastMonth: total(previousMonthKey(new Date(year, month - 1, day))) };
};

export const SHOWS = Object.freeze([
  { value: "all", label: "All" },
  { value: "attention", label: "Needs attention" },
]);

export const SORTS = Object.freeze([
  { value: "usage", label: "Most used first" },
  { value: "name", label: "Name" },
  { value: "limit", label: "Largest limit first" },
]);

const read = (options, value) => (options.some((option) => option.value === value) ? value : options[0].value);
export const readShow = (value) => read(SHOWS, value);
export const readSort = (value) => read(SORTS, value);

export const needsAttention = (item) => item.over || item.percent >= 90;

// `items` arrive already ordered by usage.
export const filterBudgets = (items, { show = "all", sort = "usage", query = "" }) => {
  const needle = normalizeName(query);
  const found = items.filter(
    (item) =>
      (show !== "attention" || needsAttention(item)) &&
      (!needle || normalizeName(`${item.name} ${categoryOf(item)}`).includes(needle))
  );

  if (sort === "name") return [...found].sort((a, b) => a.name.localeCompare(b.name));
  if (sort === "limit") return [...found].sort((a, b) => b.limit - a.limit);
  return found;
};
