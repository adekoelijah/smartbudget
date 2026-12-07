// The plan inside a challenge: how many saving periods it has, what each one
// asks for, and whether the user is keeping up. Money is integer kobo inside.

import { fromMinor, toMinor } from "../../../../utils/money";
import { addMonths } from "../SavingsForecast/forecast";

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_PERIODS = 400;
const STEP_DAYS = { daily: 1, weekly: 7, biweekly: 14 };

const parse = (value) => {
  const [y, m, d] = String(value).slice(0, 10).split("-").map(Number);
  return { y, m: m - 1, d };
};
const stamp = ({ y, m, d }) => Date.UTC(y, m, d);
const fromStamp = (time) => {
  const date = new Date(time);
  return { y: date.getUTCFullYear(), m: date.getUTCMonth(), d: date.getUTCDate() };
};

// First day of every saving period, from the start date to the end date.
// Monthly periods follow the calendar, so the 31st plus a month is the month's last day.
export const periodStarts = (challenge) => {
  const start = parse(challenge.startDate);
  const end = stamp(parse(challenge.endDate));
  const type = challenge.frequency?.type ?? "weekly";
  const starts = [];

  for (let index = 0; index < MAX_PERIODS; index += 1) {
    const day = type === "monthly" ? addMonths(start, index) : fromStamp(stamp(start) + index * (STEP_DAYS[type] ?? 7) * DAY_MS);
    if (stamp(day) > end) break;
    starts.push(day);
  }

  return starts;
};

// What each period asks for, in kobo, adding up to the target. A step-up
// challenge starts at its first amount and adds its step each period; when
// that does not add up to the target, or for any other type, it is split evenly.
export const periodAmounts = (challenge) => {
  const count = periodStarts(challenge).length;
  const target = toMinor(challenge.target?.targetAmount);
  if (count === 0) return [];

  const first = toMinor(challenge.target?.startingAmount);
  const step = toMinor(challenge.target?.incrementAmount);

  if (challenge.challengeType === "incremental" && first > 0 && step > 0) {
    const amounts = Array.from({ length: count }, (_, index) => first + index * step);
    if (amounts.reduce((sum, amount) => sum + amount, 0) === target) return amounts;
  }

  // Any odd kobo goes on the last period.
  const base = Math.floor(target / count);
  const amounts = Array(count).fill(base);
  amounts[count - 1] += target - base * count;
  return amounts;
};

// The target a step-up plan adds up to: first amount, plus the step each period after.
export const stepUpTotal = (first, step, periods) => {
  const firstMinor = toMinor(first);
  const stepMinor = toMinor(step);
  return fromMinor(periods * firstMinor + (stepMinor * periods * (periods - 1)) / 2);
};

const expectedThrough = (amounts, index) => amounts.slice(0, index + 1).reduce((sum, amount) => sum + amount, 0);

// Index of the period we are in, or -1 before the start.
const currentIndex = (starts, today) => starts.reduce((found, day, index) => (stamp(day) <= stamp(today) ? index : found), -1);

export const FREQUENCY_UNIT = Object.freeze({ daily: "day", weekly: "week", biweekly: "2 weeks", monthly: "month" });

// How the challenge stands today. `contributed` is naira saved so far.
export const scheduleState = (challenge, contributed, today) => {
  const starts = periodStarts(challenge);
  const amounts = periodAmounts(challenge);
  const saved = toMinor(contributed);
  const index = currentIndex(starts, today);
  const next = starts[index + 1] ?? null;

  const rows = starts.map((day, position) => {
    const paid = saved >= expectedThrough(amounts, position);
    const started = position <= index;
    return {
      position,
      day,
      amount: fromMinor(amounts[position]),
      state: paid ? "paid" : !started ? "upcoming" : position === index ? "due" : "missed",
    };
  });

  let status = "not_started";
  if (index >= 0) {
    if (saved >= expectedThrough(amounts, index)) status = next && saved >= expectedThrough(amounts, index + 1) ? "ahead" : "on_track";
    else status = index === 0 || saved >= expectedThrough(amounts, index - 1) ? "due" : "behind";
  }

  return {
    rows,
    periods: starts.length,
    // To be on schedule today: everything asked up to and including this period.
    dueNow: index < 0 ? 0 : fromMinor(Math.max(expectedThrough(amounts, index) - saved, 0)),
    nextDay: next,
    nextAmount: next ? fromMinor(amounts[index + 1]) : null,
    currentAmount: index >= 0 ? fromMinor(amounts[index]) : null,
    status,
    perPeriod: amounts.length ? fromMinor(Math.ceil(toMinor(challenge.target?.targetAmount) / amounts.length)) : 0,
  };
};
