// What a list of transactions says about someone's money, and what next month is
// likely to look like. Everything is a plain rule over the rows, in integer kobo.

import { fromMinor } from "../../../../utils/money.js";
import { kindOf } from "../../../../utils/transactions.js";

// Too little history says nothing about a monthly habit.
export const MIN_DAYS = 28;
const BASIS_MONTHS = 6;
// A statement that starts a few days into a month still describes that month.
const EDGE_DAYS = 5;
const DAY_MS = 24 * 60 * 60 * 1000;

const toMinor = (value) => Math.round(Number(value) * 100);
const sum = (values) => values.reduce((total, value) => total + value, 0);
const mean = (values) => (values.length ? sum(values) / values.length : 0);

const median = (values) => {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};

// Later months count for more.
const weighted = (values) => {
  const weights = values.map((_, index) => index + 1);
  return values.length ? sum(values.map((value, index) => value * weights[index])) / sum(weights) : 0;
};

const meanDeviation = (values) => mean(values.map((value) => Math.abs(value - mean(values))));
const variability = (values) => (mean(values) ? meanDeviation(values) / mean(values) : 0);

const dayNumber = (date) => Date.parse(`${date}T00:00:00Z`) / DAY_MS;

const monthsBetween = (from, to) => {
  const keys = [];
  let [year, month] = from.split("-").map(Number);
  for (let key = from.slice(0, 7); key <= to.slice(0, 7); key = `${year}-${String(month).padStart(2, "0")}`) {
    keys.push(key);
    month += 1;
    if (month > 12) [year, month] = [year + 1, 1];
  }
  return keys;
};

const isFullMonth = (key, from, to) => {
  const [year, month] = key.split("-").map(Number);
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const startsLate = from.startsWith(key) && Number(from.slice(8)) > EDGE_DAYS;
  const endsEarly = to.startsWith(key) && Number(to.slice(8)) < last - EDGE_DAYS;
  return !startsLate && !endsEarly;
};

const totalsOf = (rows) => {
  const totals = { income: 0, expense: 0, saved: 0, withdrawn: 0, refund: 0 };
  for (const row of rows) totals[row.kind] += row.minor;
  return totals;
};

// The months the averages are taken from. Without one full month, the whole
// period is stretched or shrunk to the length of a month.
const basisOf = (rows, months, days) => {
  const full = months.filter(({ full: complete }) => complete).slice(-BASIS_MONTHS);
  if (full.length) return { periods: full.map(({ key }) => ({ key, rows: rows.filter(({ date }) => date.startsWith(key)), scale: 1 })), full: true };
  return { periods: [{ key: "period", rows, scale: 30.44 / days }], full: false };
};

const series = (periods, pick) => periods.map(({ rows, scale }) => sum(rows.filter(pick).map(({ minor }) => minor)) * scale);

const categoriesOf = (periods) => {
  const names = [...new Set(periods.flatMap(({ rows }) => rows.filter(({ kind }) => kind === "expense").map(({ category }) => category)))];
  const list = names.map((category) => {
    const values = series(periods, (row) => row.kind === "expense" && row.category === category);
    const earlier = mean(values.slice(0, -1));
    return {
      category,
      monthly: mean(values),
      next: weighted(values),
      // The latest month against the months before it.
      change: values.length > 1 && earlier ? Math.round(((values.at(-1) - earlier) / earlier) * 100) : null,
    };
  });
  const total = sum(list.map(({ monthly }) => monthly));

  return list
    .sort((a, b) => b.monthly - a.monthly)
    .map(({ category, monthly, next, change }) => ({
      category,
      monthly: fromMinor(Math.round(monthly)),
      next: fromMinor(Math.round(next)),
      share: total ? Math.round((monthly / total) * 100) : 0,
      change,
    }));
};

const MONTH_WORDS = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/g;

// "NIP SALARY OCT 2026" and "NIP SALARY NOV 2026" are the same payment.
const payeeKey = (title) =>
  title.toLowerCase().replace(MONTH_WORDS, " ").replace(/[^a-z]+/g, " ").trim();

// Payments of a similar size that come about once a month and are still coming.
const recurringOf = (rows, months, lastDay) => {
  const groups = new Map();
  for (const row of rows) {
    const key = payeeKey(row.title);
    if (!key || row.kind === "refund" || row.kind === "withdrawn") continue;
    const id = `${row.type}|${key}`;
    groups.set(id, [...(groups.get(id) ?? []), row]);
  }

  const needed = Math.max(2, Math.min(3, months));

  return [...groups.values()]
    .flatMap((group) => {
      const seen = new Set(group.map(({ date }) => date.slice(0, 7))).size;
      if (seen < needed || group.length > seen * 1.5) return [];

      const amount = median(group.map(({ minor }) => minor));
      const steady = group.filter(({ minor }) => Math.abs(minor - amount) <= amount * 0.15).length;
      const latest = group.reduce((a, b) => (a.date > b.date ? a : b));
      if (steady < group.length * 0.75 || lastDay - dayNumber(latest.date) > 45) return [];

      return [{
        title: latest.title,
        category: latest.category,
        type: latest.type,
        kind: latest.kind,
        amount: fromMinor(Math.round(amount)),
        day: Math.round(median(group.map(({ date }) => Number(date.slice(8))))),
        months: seen,
      }];
    })
    .sort((a, b) => b.amount - a.amount);
};

const confidenceOf = (periods, full, spending) => {
  const count = periods.length;
  const swing = variability(spending);
  if (!full) return { level: "low", reason: "There is no complete calendar month, so figures are scaled from a shorter period." };
  if (count === 1) return { level: "low", reason: "Only one complete month to learn from. Add more months for a better estimate." };
  if (swing > 0.5) return { level: "low", reason: "Your spending changes a lot from month to month." };
  if (count >= 4 && swing <= 0.2) return { level: "high", reason: `${count} complete months with steady spending.` };
  return { level: "medium", reason: `Based on ${count} complete months. Six steady months would make it firmer.` };
};

// `rows` are { date: "YYYY-MM-DD", title, category, type, amount }. Returns null
// when there are none.
export const analyseStatement = (input) => {
  const rows = input
    .filter((row) => row.date && Number(row.amount) > 0)
    .map((row) => ({ ...row, minor: toMinor(row.amount), kind: kindOf(row) }))
    .sort((a, b) => a.date.localeCompare(b.date));
  if (!rows.length) return null;

  const from = rows[0].date;
  const to = rows.at(-1).date;
  const days = dayNumber(to) - dayNumber(from) + 1;
  const months = monthsBetween(from, to).map((key) => ({
    key,
    full: isFullMonth(key, from, to),
    totals: totalsOf(rows.filter(({ date }) => date.startsWith(key))),
  }));
  const totals = totalsOf(rows);
  const naira = (value) => fromMinor(Math.round(value));

  const result = {
    from,
    to,
    days,
    count: rows.length,
    enough: days >= MIN_DAYS,
    totals: Object.fromEntries(Object.entries(totals).map(([kind, value]) => [kind, naira(value)])),
    months: months.map(({ key, full, totals: month }) => ({
      key,
      full,
      income: naira(month.income),
      expense: naira(month.expense),
      saved: naira(month.saved - month.withdrawn),
      net: naira(month.income - month.expense),
    })),
  };
  if (!result.enough) return result;

  const { periods, full } = basisOf(rows, months, days);
  const income = series(periods, ({ kind }) => kind === "income");
  const spending = series(periods, ({ kind }) => kind === "expense");
  const saved = series(periods, ({ kind }) => kind === "saved").map(
    (value, index) => value - series(periods, ({ kind }) => kind === "withdrawn")[index]
  );
  const expected = weighted(spending);
  // At least a tenth either way: no month repeats exactly.
  const spread = periods.length > 1 ? Math.max(meanDeviation(spending), expected * 0.1) : expected * 0.2;
  const recurring = recurringOf(rows, months.length, dayNumber(to));

  return {
    ...result,
    basis: { months: periods.length, full },
    typical: {
      income: naira(median(income)),
      expense: naira(median(spending)),
      saved: naira(median(saved)),
      surplus: naira(median(income) - median(spending)),
    },
    forecast: {
      income: naira(weighted(income)),
      expense: naira(expected),
      low: naira(Math.max(0, expected - spread)),
      high: naira(expected + spread),
      surplus: naira(weighted(income) - expected),
      committed: naira(sum(recurring.filter(({ kind }) => kind === "expense").map(({ amount }) => toMinor(amount)))),
    },
    variability: { income: variability(income), expense: variability(spending) },
    categories: categoriesOf(periods),
    recurring,
    confidence: confidenceOf(periods, full, spending),
  };
};
