// Periods, chart columns and comparisons for the reports page.
import { subtractMoney } from "../../utils/money.js";
import {
  categoryBreakdown,
  describeRange,
  formatDay,
  formatSpan,
  inRange,
  percentChange,
  periodRange,
  summarize,
} from "../dashboard/dashboardView.js";

export const PERIODS = Object.freeze([
  { value: "this-month", label: "This month" },
  { value: "last-month", label: "Last month" },
  { value: "7-days", label: "Last 7 days" },
  { value: "this-year", label: "This year" },
  { value: "12-months", label: "Last 12 months" },
  { value: "all", label: "All time" },
  { value: "custom", label: "Choose dates" },
]);

const readDay = (value) => (/^\d{4}-\d{2}-\d{2}$/.test(value ?? "") ? value : "");

export const readFilters = (params) => ({
  period: PERIODS.some((item) => item.value === params.get("period")) ? params.get("period") : "this-month",
  from: readDay(params.get("from")),
  to: readDay(params.get("to")),
});

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY_MS = 86_400_000;
const time = (day) => Date.parse(`${day}T00:00:00.000Z`);
const addDays = (day, count) => new Date(time(day) + count * DAY_MS).toISOString().slice(0, 10);
const daysBetween = (from, to) => Math.round((time(to) - time(from)) / DAY_MS) + 1;

// `previous` is the earlier stretch of the same length, or null when there is none.
export const reportRange = ({ period, from, to }, today) => {
  if (period === "7-days") {
    const start = addDays(today, -6);
    return { from: start, to: today, previous: { from: addDays(start, -7), to: addDays(start, -1) } };
  }

  if (period === "this-year") {
    const year = Number(today.slice(0, 4));
    const sameDay = today.slice(5) === "02-29" ? "02-28" : today.slice(5);
    return { from: `${year}-01-01`, to: `${year}-12-31`, previous: { from: `${year - 1}-01-01`, to: `${year - 1}-${sameDay}` } };
  }

  if (period === "custom") {
    if (!from && !to) return { from: "", to: "9999-12-31", previous: null };
    const range = { from: from || "0000-01-01", to: to || "9999-12-31", previous: null };
    if (from && to && from <= to) range.previous = { from: addDays(from, -daysBetween(from, to)), to: addDays(from, -1) };
    return range;
  }

  return periodRange(period, today);
};

export const describePeriod = ({ period, from, to }, today) => {
  if (period === "custom" && from && !to) return `From ${formatDay(from)}`;
  if (period === "custom" && to && !from) return `Up to ${formatDay(to)}`;
  return describeRange(reportRange({ period, from, to }, today));
};

const dayLabel = (day) => `${Number(day.slice(8))} ${MONTHS[Number(day.slice(5, 7)) - 1]}`;

const nextMonth = (day) => {
  const [year, month] = day.split("-").map(Number);
  return new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 10);
};

// Column size follows the length of the period, so a chart stays readable.
const unitFor = (from, to) => {
  const days = daysBetween(from, to);
  if (days <= 10) return "day";
  if (days <= 62) return "week";
  const months = (Number(to.slice(0, 4)) - Number(from.slice(0, 4))) * 12 + Number(to.slice(5, 7)) - Number(from.slice(5, 7)) + 1;
  return months <= 18 ? "month" : "year";
};

const column = {
  day: (start) => ({ end: start, label: dayLabel(start), name: formatDay(start) }),
  week: (start, to) => {
    const end = addDays(start, 6) < to ? addDays(start, 6) : to;
    return { end, label: dayLabel(start), name: formatSpan({ from: start, to: end }) };
  },
  month: (start, to) => {
    const last = addDays(nextMonth(start), -1);
    return { end: last < to ? last : to, label: MONTHS[Number(start.slice(5, 7)) - 1], name: formatDay(start).replace(/^\d+ /, "") };
  },
  year: (start, to) => {
    const last = `${start.slice(0, 4)}-12-31`;
    return { end: last < to ? last : to, label: start.slice(0, 4), name: start.slice(0, 4) };
  },
};

// `list` is already limited to the period.
export const buckets = (list, filters, today) => {
  let { from, to } = reportRange(filters, today);

  // Open-ended periods are drawn over the records they contain.
  if (filters.period === "all" || filters.period === "custom") {
    const days = list.map((item) => item.day).filter(Boolean).sort();
    if (days.length === 0) return { buckets: [], unit: "month", truncated: false };
    [from, to] = [days[0], days.at(-1)];
  }

  const unit = unitFor(from, to);
  const columns = [];

  for (let start = from; start <= to; ) {
    const { end, label, name } = column[unit](start, to);
    const { income, expense, net } = summarize(inRange(list, { from: start, to: end }));
    columns.push({ label, name, income, expense, net });
    start = addDays(end, 1);
  }

  return { buckets: columns, unit, truncated: false };
};

// Every category in the period, each beside the same category in the earlier one.
export const categoryTable = (current, previous, type) => {
  const before = previous && new Map(categoryBreakdown(previous, Infinity, type).map((item) => [item.name, item.amount]));

  return categoryBreakdown(current, Infinity, type).map((item) => {
    const earlier = before ? before.get(item.name) ?? 0 : null;
    return {
      ...item,
      previous: earlier,
      difference: earlier === null ? null : subtractMoney(item.amount, earlier),
      change: earlier === null ? null : percentChange(item.amount, earlier),
    };
  });
};

export const largestExpenses = (list, limit = 5) =>
  list
    .filter((item) => item.type === "expense")
    .sort((a, b) => b.amount - a.amount || b.day.localeCompare(a.day))
    .slice(0, limit);

export const buildReport = (all, filters, today) => {
  const range = reportRange(filters, today);
  const list = inRange(all, range);
  const earlier = range.previous && inRange(all, range.previous);

  return {
    range,
    list,
    summary: summarize(list),
    previous: earlier && summarize(earlier),
    chart: buckets(list, filters, today),
    expenses: categoryTable(list, earlier, "expense"),
    income: categoryTable(list, earlier, "income"),
    largest: largestExpenses(list),
  };
};
