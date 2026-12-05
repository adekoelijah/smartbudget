// Filtering, ordering and paging for the transactions page.
import { fromMinor, toMinor } from "../../utils/money.js";
import { formatDay, inRange, periodRange } from "../dashboard/dashboardView.js";

export const PERIODS = Object.freeze([
  { value: "all", label: "All time" },
  { value: "this-month", label: "This month" },
  { value: "last-month", label: "Last month" },
  { value: "3-months", label: "Last 3 months" },
  { value: "12-months", label: "Last 12 months" },
  { value: "custom", label: "Choose dates" },
]);

export const TYPES = Object.freeze([
  { value: "all", label: "All" },
  { value: "income", label: "Money in" },
  { value: "expense", label: "Money out" },
]);

export const SORTS = Object.freeze([
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "largest", label: "Largest amount" },
  { value: "smallest", label: "Smallest amount" },
]);

export const PAGE_SIZE = 20;

const oneOf = (options, value) => (options.some((option) => option.value === value) ? value : options[0].value);
const readDay = (value) => (/^\d{4}-\d{2}-\d{2}$/.test(value ?? "") ? value : "");

// The address bar is user input, so anything unknown falls back to the default.
export const readFilters = (params) => ({
  query: params.get("q") ?? "",
  type: oneOf(TYPES, params.get("type")),
  category: params.get("category") ?? "",
  period: oneOf(PERIODS, params.get("period")),
  from: readDay(params.get("from")),
  to: readDay(params.get("to")),
  sort: oneOf(SORTS, params.get("sort")),
  page: Math.max(1, Number.parseInt(params.get("page"), 10) || 1),
});

export const isFiltered = (filters) =>
  Boolean(filters.query.trim() || filters.category) || filters.type !== "all" || filters.period !== "all";

export const dateRange = (filters, today) => {
  if (filters.period !== "custom") return periodRange(filters.period, today);
  if (!filters.from && !filters.to) return periodRange("all", today);
  return { from: filters.from || "0000-01-01", to: filters.to || "9999-12-31" };
};

export const rangeError = ({ period, from, to }) =>
  period === "custom" && from && to && from > to ? "The start date is after the end date." : "";

// "Food" and "food" were both saved by earlier forms, so they are one category.
export const categoryOptions = (list) => {
  const names = new Map();
  for (const { category } of list) {
    const key = category.toLowerCase();
    if (!names.has(key)) names.set(key, category.charAt(0).toUpperCase() + category.slice(1));
  }
  return [...names].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label));
};

const byNewest = (a, b) => b.day.localeCompare(a.day) || b.createdAt.localeCompare(a.createdAt);
const COMPARE = {
  newest: byNewest,
  oldest: (a, b) => byNewest(b, a),
  largest: (a, b) => b.amount - a.amount || byNewest(a, b),
  smallest: (a, b) => a.amount - b.amount || byNewest(a, b),
};

export const applyFilters = (list, filters, today) => {
  if (rangeError(filters)) return [];

  const query = filters.query.trim().toLowerCase();
  const category = filters.category.toLowerCase();

  return inRange(list, dateRange(filters, today))
    .filter(
      (item) =>
        (filters.type === "all" || item.type === filters.type) &&
        (!category || item.category.toLowerCase() === category) &&
        (!query || [item.title, item.category, item.note].some((text) => text.toLowerCase().includes(query)))
    )
    .sort(COMPARE[filters.sort]);
};

export const paginate = (list, page, size = PAGE_SIZE) => {
  const pages = Math.max(1, Math.ceil(list.length / size));
  const current = Math.min(page, pages);
  const start = (current - 1) * size;
  const items = list.slice(start, start + size);
  return { items, page: current, pages, first: items.length ? start + 1 : 0, last: start + items.length, total: list.length };
};

export const dayHeading = (day, today) => {
  if (!day) return "No date";
  if (day === today) return "Today";
  const yesterday = new Date(`${today}T00:00:00.000Z`);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  return day === yesterday.toISOString().slice(0, 10) ? "Yesterday" : formatDay(day);
};

// Rows under one heading per day. Only meaningful when the list is in date order.
export const groupByDay = (items, today) => {
  const groups = [];
  for (const item of items) {
    const last = groups.at(-1);
    if (last?.day === item.day) last.items.push(item);
    else groups.push({ day: item.day, label: dayHeading(item.day, today), items: [item] });
  }
  return groups;
};

export const signedTotal = (items) =>
  fromMinor(items.reduce((sum, item) => sum + (item.type === "income" ? 1 : -1) * toMinor(item.amount), 0));

export const describeFilters = (filters, today) => {
  const range = dateRange(filters, today);
  const parts = [
    !range.from
      ? "All dates"
      : filters.period === "custom" && !filters.from
        ? `Up to ${formatDay(range.to)}`
        : filters.period === "custom" && !filters.to
          ? `From ${formatDay(range.from)}`
          : `${formatDay(range.from)} to ${formatDay(range.to)}`,
  ];
  if (filters.type !== "all") parts.push(TYPES.find((type) => type.value === filters.type).label);
  if (filters.category) parts.push(`Category: ${filters.category}`);
  if (filters.query.trim()) parts.push(`Search: "${filters.query.trim()}"`);
  return parts.join(" · ");
};
