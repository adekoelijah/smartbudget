// Pure forecast rules. Money is calculated in integer kobo.
// Assumption: the first monthly deposit is made today.

import { fromMinor, sumMoney, toMinor } from "../../../../utils/money";

const MAX_MONTHS = 600;
const CHART_MONTHS = 120;
const CHART_POINTS = 24;

// Saving plan frequencies expressed as payments per month.
export const PER_MONTH = Object.freeze({ daily: 365 / 12, weekly: 52 / 12, biweekly: 26 / 12, monthly: 1, quarterly: 1 / 3 });

// Decimal128 fields arrive as { $numberDecimal: "5000" }.
export const toAmount = (value) => {
  const number = Number(value?.$numberDecimal ?? value ?? 0);
  return Number.isFinite(number) && number > 0 ? number : 0;
};

const idOf = (value) => String(value?._id ?? value?.id ?? value ?? "");

export const planMonthlyAmount = (plan) => {
  const factor = PER_MONTH[plan?.contribution?.frequency];
  const amount = toAmount(plan?.contribution?.amount);

  return factor && amount ? fromMinor(Math.round(toMinor(amount) * factor)) : 0;
};

// Calendar days are { y, m, d }, so time zones cannot shift them.
export const localDay = (date) => ({ y: date.getFullYear(), m: date.getMonth(), d: date.getDate() });

const targetDay = (value) => {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return null;

  return { y: date.getUTCFullYear(), m: date.getUTCMonth(), d: date.getUTCDate() };
};

const stamp = ({ y, m, d }) => Date.UTC(y, m, d);

// The 31st plus one month is the last day of the next month.
export const addMonths = ({ y, m, d }, count) => {
  const last = new Date(Date.UTC(y, m + count + 1, 0));
  return { y: last.getUTCFullYear(), m: last.getUTCMonth(), d: Math.min(d, last.getUTCDate()) };
};

export const formatDay = (day, options = { day: "numeric", month: "short", year: "numeric" }) =>
  day ? new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(stamp(day)) : "—";

// "May ’27", so a year is never read as a day.
const shortMonth = (day) => `${formatDay(day, { month: "short" })} ’${String(day.y).slice(-2)}`;

// Monthly deposits that can be made from today up to and including the target date.
const depositsBy = (today, target) => {
  if (!target || stamp(target) < stamp(today)) return 0;

  let months = (target.y - today.y) * 12 + (target.m - today.m);
  if (stamp(addMonths(today, months)) > stamp(target)) months -= 1;

  return months + 1;
};

export const toGoal = (raw, plans) => {
  const id = idOf(raw);
  const plan = plans.find((item) => idOf(item.goal) === id);

  return {
    id,
    name: raw.name,
    currency: raw.currency || "NGN",
    saved: toAmount(raw.currentAmount),
    target: toAmount(raw.targetAmount),
    targetDate: raw.targetDate,
    // A saving plan wins over the amount noted on the goal.
    planAmount:
      planMonthlyAmount(plan) ||
      planMonthlyAmount({
        contribution: { frequency: raw.contributionFrequency, amount: raw.plannedContributionAmount },
      }),
  };
};

export const requiredMonthly = (goal, today) => {
  const remaining = Math.max(0, toMinor(goal.target) - toMinor(goal.saved));
  const deposits = depositsBy(today, targetDay(goal.targetDate));

  // Rounded up to the kobo so the deposits add up to at least the target.
  return deposits ? fromMinor(Math.ceil(remaining / deposits)) : null;
};

// What the page starts with: the plan, else what finishing on time needs.
export const defaultMonthly = (goal, today) =>
  goal.planAmount ||
  requiredMonthly(goal, today) ||
  fromMinor(Math.ceil(Math.max(0, toMinor(goal.target) - toMinor(goal.saved)) / 12));

export const forecastGoal = (goal, monthly, today) => {
  const remaining = Math.max(0, toMinor(goal.target) - toMinor(goal.saved));
  const pace = toMinor(monthly);
  const target = targetDay(goal.targetDate);
  const deposits = depositsBy(today, target);
  const required = requiredMonthly(goal, today);
  const months = remaining === 0 ? 0 : pace > 0 ? Math.ceil(remaining / pace) : null;
  const reachable = months !== null && months <= MAX_MONTHS;

  let status = "behind";
  if (remaining === 0) status = "complete";
  else if (!deposits) status = "overdue";
  else if (months === null) status = "no_pace";
  else if (months <= deposits) status = "on_track";

  return {
    status,
    remaining: fromMinor(remaining),
    months,
    deposits,
    required,
    targetDay: target,
    finishDay: months === 0 ? today : reachable ? addMonths(today, months - 1) : null,
    shortfall: status === "behind" && required !== null ? fromMinor(toMinor(required) - pace) : 0,
  };
};

// Balance after each deposit, at the chosen amount and at the required amount.
export const projectionPoints = (goal, monthly, today) => {
  const { months, deposits, required } = forecastGoal(goal, monthly, today);
  const horizon = Math.min(CHART_MONTHS, Math.max(months ?? 0, deposits, 1));
  const step = Math.ceil(horizon / CHART_POINTS);
  const counts = [];

  for (let count = 0; count < horizon; count += step) counts.push(count);
  counts.push(horizon);
  // The last deposit before the target date gets its own point, so the chart can mark it.
  if (deposits > 0 && deposits <= horizon && !counts.includes(deposits)) counts.push(deposits);
  counts.sort((x, y) => x - y);

  const balance = (count, amount) =>
    fromMinor(Math.min(Math.max(toMinor(goal.target), toMinor(goal.saved)), toMinor(goal.saved) + count * toMinor(amount)));

  return counts.map((count) => ({
    count,
    label: count === 0 ? "Now" : shortMonth(addMonths(today, count - 1)),
    pace: balance(count, monthly),
    needed: required === null ? null : balance(count, required),
    isTarget: count === deposits,
  }));
};

// Totals cover naira goals only, because amounts in other currencies cannot be added.
export const summarize = (goals, today) => {
  const naira = goals.filter(({ currency }) => currency === "NGN");

  return {
    saved: sumMoney(naira, (goal) => goal.saved),
    target: sumMoney(naira, (goal) => goal.target),
    required: sumMoney(naira, (goal) => requiredMonthly(goal, today) ?? 0),
    planned: sumMoney(naira, (goal) => goal.planAmount),
    overdue: goals.filter((goal) => forecastGoal(goal, 0, today).status === "overdue").length,
    otherCurrencies: goals.length - naira.length,
  };
};

export const parseAmount = (text) => {
  const clean = String(text).replace(/,/g, "").trim();
  return /^\d+(\.\d{0,2})?$/.test(clean) && Number(clean) <= 1e12 ? Number(clean) : null;
};
