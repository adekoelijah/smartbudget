// Pure rules for judging a goal: what it needs, and whether the user can afford
// it. All money is integer kobo inside; inputs and outputs are naira. Deposits
// are counted by the forecast module, so this page and the forecast agree.

import { fromMinor, toMinor } from "../../../../utils/money";
import { addMonths, forecastGoal } from "../SavingsForecast/forecast";

// Averages used to turn a monthly amount into weekly and daily ones.
const WEEKS_PER_MONTH = 4.348;
const DAYS_PER_MONTH = 30.4375;

// Share of free money a goal may take and still count as comfortable.
const COMFORTABLE_SHARE = 0.5;

const pad = (value) => String(value).padStart(2, "0");

// The deadline for a plan of `months` monthly deposits: deposits fall on the
// same day each month starting today, and the deadline is the day before the
// next one would be due. So 13 months means exactly 13 deposits.
export const deadlineForMonths = (today, months) => {
  const end = addMonths(today, months);
  const day = new Date(Date.UTC(end.y, end.m, end.d - 1));
  return `${day.getUTCFullYear()}-${pad(day.getUTCMonth() + 1)}-${pad(day.getUTCDate())}`;
};

// What you must save is rounded up, so the deposits always reach the target.
const per = (monthlyMinor, divisor) => fromMinor(Math.ceil(monthlyMinor / divisor));

export const feasibilityOf = ({ remaining, required, free }) => {
  if (remaining <= 0) return { status: "completed", ratio: null };
  if (required === null || free === null) return { status: "unknown", ratio: null };
  if (free <= 0) return { status: "unrealistic", ratio: null };

  const ratio = toMinor(required) / toMinor(free);
  return { status: ratio <= COMFORTABLE_SHARE ? "comfortable" : ratio <= 1 ? "tight" : "unrealistic", ratio };
};

// Ways to make a tight or unrealistic goal fit. Null when there is no free money to plan with.
const alternativesFor = ({ remaining, saved, deposits, free }) => {
  const freeMinor = toMinor(free);
  const remainingMinor = toMinor(remaining);
  if (freeMinor <= 0 || deposits <= 0) return null;

  // Deposits needed if the goal may use half, or all, of what is free.
  const comfortable = Math.ceil(remainingMinor / (freeMinor * COMFORTABLE_SHARE));
  const fastest = Math.ceil(remainingMinor / freeMinor);

  return {
    extendToMonths: Math.max(comfortable, 1),
    minimumMonths: Math.max(fastest, 1),
    // Rounded down: a target we say you can reach must not be above what you can save.
    reduceTargetTo: fromMinor(toMinor(saved) + freeMinor * deposits),
    // Saved up front so the monthly share drops to half of what is free.
    startWith: fromMinor(Math.max(remainingMinor - Math.floor(freeMinor * COMFORTABLE_SHARE * deposits), 0)),
  };
};

// goal: { target, saved, targetDate }. free: spare money a month, or null when unknown.
export const analyzeGoal = (goal, today, free = null) => {
  const forecast = forecastGoal(goal, 0, today);
  const { remaining, required, deposits } = forecast;
  const monthlyMinor = required === null ? null : toMinor(required);
  const feasibility = feasibilityOf({ remaining, required, free });

  return {
    remaining,
    deposits,
    months: deposits,
    required,
    weekly: monthlyMinor === null ? null : per(monthlyMinor, WEEKS_PER_MONTH),
    daily: monthlyMinor === null ? null : per(monthlyMinor, DAYS_PER_MONTH),
    targetDay: forecast.targetDay,
    daysLeft: forecast.targetDay ? Math.round((Date.UTC(forecast.targetDay.y, forecast.targetDay.m, forecast.targetDay.d) - Date.UTC(today.y, today.m, today.d)) / 864e5) : null,
    isOverdue: remaining > 0 && deposits === 0,
    free,
    ...feasibility,
    alternatives:
      feasibility.status === "tight" || feasibility.status === "unrealistic"
        ? alternativesFor({ remaining, saved: goal.saved, deposits, free })
        : null,
  };
};

// Spare money for one goal: what is left after the other open goals take their share.
export const freeAfterOthers = (surplus, others) =>
  surplus === null || surplus === undefined ? null : fromMinor(toMinor(surplus) - others.reduce((sum, amount) => sum + toMinor(amount), 0));

// Health of all open goals together.
export const planHealth = (neededTotal, surplus) => {
  if (surplus === null || surplus === undefined) return { status: "unknown", ratio: null, spare: null };
  if (neededTotal <= 0) return { status: "comfortable", ratio: 0, spare: surplus };

  const spare = fromMinor(toMinor(surplus) - toMinor(neededTotal));
  const { status, ratio } = feasibilityOf({ remaining: 1, required: neededTotal, free: surplus });
  return { status, ratio, spare };
};

export const FEASIBILITY_STYLES = Object.freeze({
  comfortable: { label: "Comfortable", className: "border-emerald-200 bg-emerald-50 text-emerald-800", bar: "bg-emerald-500" },
  tight: { label: "Tight", className: "border-amber-200 bg-amber-50 text-amber-800", bar: "bg-amber-500" },
  unrealistic: { label: "Out of reach", className: "border-red-200 bg-red-50 text-red-800", bar: "bg-red-500" },
  completed: { label: "Done", className: "border-emerald-200 bg-emerald-50 text-emerald-800", bar: "bg-emerald-500" },
  unknown: { label: "Not enough data", className: "border-slate-200 bg-slate-100 text-slate-700", bar: "bg-slate-400" },
});
