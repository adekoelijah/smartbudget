// Every figure on the dashboard comes from here, so two panels cannot disagree.
import { fromMinor, subtractMoney, sumMoney, toMinor } from "../../utils/money.js";
import { normalizeTransactions } from "../../utils/transactions.js";

export { normalizeTransactions };

export const PERIODS = Object.freeze([
  { value: "this-month", label: "This month" },
  { value: "last-month", label: "Last month" },
  { value: "3-months", label: "3 months" },
  { value: "12-months", label: "12 months" },
  { value: "all", label: "All time" },
]);

export const readPeriod = (value) => (PERIODS.some((period) => period.value === value) ? value : "this-month");

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const pad = (number) => String(number).padStart(2, "0");

const shiftMonth = (month, by) => {
  const [year, number] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year, number - 1 + by, 1));
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}`;
};

const daysIn = (month) => {
  const [year, number] = month.split("-").map(Number);
  return new Date(Date.UTC(year, number, 0)).getUTCDate();
};

const wholeMonths = (first, last) => ({ from: `${first}-01`, to: `${last}-${pad(daysIn(last))}` });

const monthLabel = (month) => `${MONTHS[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}`;

export const formatDay = (day) => (day ? `${Number(day.slice(8, 10))} ${monthLabel(day.slice(0, 7))}` : "No date");

// `today` is a local "YYYY-MM-DD". Periods that are still running are compared
// with the same stretch of the earlier period, not with a complete one.
export const periodRange = (period, today) => {
  const month = today.slice(0, 7);
  const day = Number(today.slice(8, 10));

  if (period === "all") return { from: "", to: "9999-12-31", previous: null };

  if (period === "last-month") {
    const last = shiftMonth(month, -1);
    const before = shiftMonth(month, -2);
    return { ...wholeMonths(last, last), previous: wholeMonths(before, before) };
  }

  const length = { "3-months": 3, "12-months": 12 }[period] ?? 1;
  const first = shiftMonth(month, 1 - length);
  const end = shiftMonth(month, -length);

  return {
    ...wholeMonths(first, month),
    previous: { from: `${shiftMonth(first, -length)}-01`, to: `${end}-${pad(Math.min(day, daysIn(end)))}` },
  };
};

// "1–5 Nov 2026" within a month, both dates in full otherwise.
export const formatSpan = ({ from, to }) => {
  if (from === to) return formatDay(from);
  if (from.slice(0, 7) === to.slice(0, 7)) return `${Number(from.slice(8))}–${formatDay(to)}`;
  return `${formatDay(from)} – ${formatDay(to)}`;
};

export const describeRange = ({ from, to }) => (from ? `${formatDay(from)} to ${formatDay(to)}` : "Everything you have recorded");

export const inRange = (list, range) =>
  range.from ? list.filter((item) => item.day >= range.from && item.day <= range.to) : list;

export const summarize = (list) => {
  const income = sumMoney(list.filter((item) => item.type === "income"), (item) => item.amount);
  const expense = sumMoney(list.filter((item) => item.type === "expense"), (item) => item.amount);
  const net = subtractMoney(income, expense);

  return {
    income,
    expense,
    net,
    count: list.length,
    // Without income there is nothing to take a percentage of.
    savingsRate: income > 0 ? (net / income) * 100 : null,
    spendRate: income > 0 ? (expense / income) * 100 : null,
  };
};

export const percentChange = (current, previous) =>
  previous > 0 ? Math.round(((current - previous) / previous) * 100) : null;

export const categoryBreakdown = (list, limit = 5, type = "expense") => {
  const totals = new Map();

  for (const item of list) {
    if (item.type !== type) continue;
    // "Food" and "food" were both saved by different forms.
    const key = item.category.toLowerCase();
    const entry = totals.get(key) ?? { name: key.charAt(0).toUpperCase() + key.slice(1), minor: 0, count: 0 };
    entry.minor += toMinor(item.amount);
    entry.count += 1;
    totals.set(key, entry);
  }

  const sorted = [...totals.values()].sort((a, b) => b.minor - a.minor);
  const total = sorted.reduce((sum, entry) => sum + entry.minor, 0);
  const rest = sorted.slice(limit);
  const shown = sorted.slice(0, limit);

  if (rest.length > 0) {
    shown.push({
      name: `${rest.length} other ${rest.length === 1 ? "category" : "categories"}`,
      minor: rest.reduce((sum, entry) => sum + entry.minor, 0),
      count: rest.reduce((sum, entry) => sum + entry.count, 0),
    });
  }

  return shown.map(({ name, minor, count }) => ({
    name,
    count,
    amount: fromMinor(minor),
    share: total > 0 ? (minor / total) * 100 : 0,
  }));
};

const bucket = (list, label, name, from, to) => {
  const { income, expense, net } = summarize(inRange(list, { from, to }));
  return { label, name, income, expense, net };
};

// Weeks inside a single month, calendar months otherwise.
export const cashFlowBuckets = (list, period, today) => {
  const range = periodRange(period, today);

  if (period === "this-month" || period === "last-month") {
    const month = range.from.slice(0, 7);
    const last = daysIn(month);
    const buckets = [];

    for (let start = 1; start <= last; start += 7) {
      const end = Math.min(start + 6, last);
      const label = start === end ? `${start}` : `${start}–${end}`;
      buckets.push(bucket(list, label, `${label} ${monthLabel(month)}`, `${month}-${pad(start)}`, `${month}-${pad(end)}`));
    }
    return { buckets, unit: "week", truncated: false };
  }

  const current = today.slice(0, 7);
  let length = period === "3-months" ? 3 : 12;
  let truncated = false;

  if (period === "all") {
    const earliest = list.reduce((min, item) => (item.day && (!min || item.day < min) ? item.day : min), "");
    const floor = shiftMonth(current, -11);
    truncated = Boolean(earliest) && earliest.slice(0, 7) < floor;

    length = 1;
    while (length < 12 && earliest && shiftMonth(current, 1 - length) > earliest.slice(0, 7)) length += 1;
  }

  const buckets = Array.from({ length }, (_, index) => {
    const month = shiftMonth(current, index - length + 1);
    const { from, to } = wholeMonths(month, month);
    return bucket(list, MONTHS[Number(month.slice(5, 7)) - 1], monthLabel(month), from, to);
  });

  return { buckets, unit: "month", truncated };
};

export const recentTransactions = (list, limit = 8) =>
  [...list].sort((a, b) => b.day.localeCompare(a.day) || b.createdAt.localeCompare(a.createdAt)).slice(0, limit);

export const largestExpense = (list) =>
  list.reduce((top, item) => (item.type === "expense" && (!top || item.amount > top.amount) ? item : top), null);

// Plain rules over the recorded figures. `money` formats an amount.
export const highlights = (list, money) => {
  const summary = summarize(list);
  const items = [];
  if (summary.count === 0) return items;

  if (summary.income === 0) {
    items.push({
      tone: "warn",
      title: "No income recorded",
      detail: `Spending of ${money(summary.expense)} has no income against it in this period.`,
    });
  } else if (summary.net < 0) {
    items.push({
      tone: "bad",
      title: "Spending is higher than income",
      detail: `You spent ${money(Math.abs(summary.net))} more than you recorded coming in.`,
    });
  } else if (summary.spendRate >= 80) {
    items.push({
      tone: "warn",
      title: "Most of your income is spent",
      detail: `${Math.round(summary.spendRate)}% of recorded income went on expenses.`,
    });
  } else {
    items.push({
      tone: "good",
      title: `You kept ${Math.floor(summary.savingsRate)}% of your income`,
      detail: `${money(summary.net)} was left after expenses.`,
    });
  }

  const largest = largestExpense(list);
  if (largest) {
    const share = Math.round((largest.amount / summary.expense) * 100);
    items.push({
      tone: "info",
      title: `Largest expense: ${largest.title}`,
      detail: `${money(largest.amount)} on ${formatDay(largest.day)}, ${share}% of spending.`,
    });
  }

  const [top, second] = categoryBreakdown(list);
  if (top && second && top.share >= 40) {
    items.push({
      tone: "warn",
      title: `${top.name} leads your spending`,
      detail: `It takes ${Math.round(top.share)}% of expenses. A budget for it would help you watch it.`,
    });
  }

  return items;
};

export const expertMessage = (summary, periodLabel, money) =>
  [
    "Hello SmartBudget Expert,",
    "",
    "I would like advice on my finances.",
    "",
    `Period: ${periodLabel}`,
    `Income: ${money(summary.income)}`,
    `Expenses: ${money(summary.expense)}`,
    `Net: ${money(summary.net)}`,
  ].join("\n");

export const csvRows = (list) => [
  ["Date", "Title", "Category", "Type", "Amount (NGN)", "Note"],
  ...recentTransactions(list, list.length).map((item) => [item.day, item.title, item.category, item.type, item.amount, item.note]),
];
