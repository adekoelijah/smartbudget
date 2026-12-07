// Extra figures for one goal's forecast page. Built on forecastGoal, so this
// page and the others cannot disagree. Money is integer kobo inside.

import { fromMinor, toMinor } from "../../../../utils/money";
import { addMonths, defaultMonthly, forecastGoal, formatDay } from "./forecast";

const DAY_MS = 24 * 60 * 60 * 1000;
const stamp = ({ y, m, d }) => Date.UTC(y, m, d);

export const MILESTONES = Object.freeze([25, 50, 75, 100]);

// What the balance would be on the target date at this monthly amount, and how
// far that is from the target. Not capped: saving more than needed shows as extra.
export const targetOutlook = (goal, monthly, today) => {
  const { deposits } = forecastGoal(goal, monthly, today);
  const projected = toMinor(goal.saved) + deposits * toMinor(monthly);
  const difference = projected - toMinor(goal.target);

  return { deposits, projected: fromMinor(projected), difference: fromMinor(difference), isShort: difference < 0 };
};

// When the balance first passes each quarter of the target. Day is null when the
// amount never gets there, and `reached` when it is already saved.
export const milestones = (goal, monthly, today) => {
  const pace = toMinor(monthly);
  const saved = toMinor(goal.saved);
  const target = toMinor(goal.target);

  return MILESTONES.map((percent) => {
    // Rounded up: a quarter is reached once the balance is at least that much.
    const amount = Math.ceil((target * percent) / 100);
    if (saved >= amount) return { percent, amount: fromMinor(amount), reached: true, day: null };

    const deposits = pace > 0 ? Math.ceil((amount - saved) / pace) : null;
    // The first deposit is today, so deposit n falls n - 1 months from now.
    return { percent, amount: fromMinor(amount), reached: false, day: deposits === null || deposits > 600 ? null : addMonths(today, deposits - 1) };
  });
};

// Whole days from the target date to the finish date: positive is late.
export const daysAfterTarget = ({ finishDay, targetDay }) =>
  finishDay && targetDay ? Math.round((stamp(finishDay) - stamp(targetDay)) / DAY_MS) : null;

export const describeDays = (days) => {
  const count = Math.abs(days);
  if (count < 14) return `${count} ${count === 1 ? "day" : "days"}`;
  if (count < 60) return `${Math.round(count / 7)} weeks`;

  const months = Math.round(count / 30.4375);
  return `${months} ${months === 1 ? "month" : "months"}`;
};

// A sentence for the result block, or null when there is no date to compare.
export const describeVsTarget = (result) => {
  const days = daysAfterTarget(result);
  if (days === null) return null;
  if (days === 0) return "On your target date";

  return days > 0 ? `${describeDays(days)} after your target date` : `${describeDays(days)} before your target date`;
};

const STEP = 1000;

// Upper end of the amount slider: twice what is needed or planned, at least ₦10,000, in whole thousands.
export const sliderMax = (required, planAmount) => Math.ceil(Math.max((required ?? 0) * 2, planAmount * 2, 10 * STEP) / STEP) * STEP;
export const SLIDER_STEP = STEP;

// How many goals are on track or behind at the amount each page starts with.
export const statusCounts = (goals, today) =>
  goals.reduce((counts, goal) => {
    const { status } = forecastGoal(goal, defaultMonthly(goal, today), today);
    return { ...counts, [status]: (counts[status] ?? 0) + 1 };
  }, {});

// The finish date as shown in the result block.
export const describeFinish = (result) => {
  if (result.status === "complete") return "Reached";
  if (result.finishDay) return formatDay(result.finishDay);

  return result.months === null ? "—" : "Over 50 years";
};
