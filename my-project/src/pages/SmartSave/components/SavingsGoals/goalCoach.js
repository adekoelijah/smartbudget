// Plain-language advice for the goals pages. Everything here is a fixed
// template filled with numbers the engine has already worked out. No model is
// involved, and no figure is calculated outside the engine.

import { toMinor } from "../../../../utils/money";
import { addMonths, forecastGoal } from "../SavingsForecast/forecast";
import { analyzeGoal } from "./goalEngine";

export const DISCLAIMER = "Guidance based on your numbers. Not professional financial advice.";

const DAY_MS = 24 * 60 * 60 * 1000;
const TRIM_SHARE = 10; // "a tenth"

const pad = (value) => String(value).padStart(2, "0");
const stamp = ({ y, m, d }) => Date.UTC(y, m, d);

const describeLate = (days) => {
  if (days < 14) return `${Math.max(days, 1)} ${days <= 1 ? "day" : "days"}`;
  if (days < 60) return `${Math.round(days / 7)} weeks`;
  const months = Math.round(days / 30.4375);
  return `${months} months`;
};

const monthsText = (count) => `${count} ${count === 1 ? "month" : "months"}`;

// A calendar date later by `months`, as the yyyy-mm-dd the form and API use.
const shiftedDate = (targetDate, months) => {
  const day = new Date(targetDate);
  const moved = addMonths({ y: day.getUTCFullYear(), m: day.getUTCMonth(), d: day.getUTCDate() }, months);
  return `${moved.y}-${pad(moved.m + 1)}-${pad(moved.d)}`;
};

const asEngineGoal = (goal) => ({ target: goal.targetAmount, saved: goal.currentAmount, targetDate: goal.targetDate });

// What one month's extra time takes off the monthly amount, or null if it takes nothing.
const saveByWaiting = (goal, today, months = 1) => {
  const now = analyzeGoal(asEngineGoal(goal), today).required;
  const later = analyzeGoal({ ...asEngineGoal(goal), targetDate: shiftedDate(goal.targetDate, months) }, today).required;
  return now !== null && later !== null && toMinor(now) > toMinor(later) ? { required: later, saving: (toMinor(now) - toMinor(later)) / 100 } : null;
};

const trimTip = (surplus, money) => {
  const top = surplus?.topCategories?.[0];
  if (!top || top.monthlyAverage <= 0) return null;

  const freed = Math.floor(toMinor(top.monthlyAverage) / TRIM_SHARE) / 100;
  return `${top.category} is your biggest spending, about ${money(top.monthlyAverage)} a month. Trimming a tenth would free ${money(freed)}.`;
};

// One goal. `pace` is what the user actually saves a month; `entriesCount` how many entries exist.
export const goalAdvice = ({ goal, analysis, pace, entriesCount, surplus, today, money }) => {
  if (goal.remainingAmount <= 0) {
    return { headline: "You have reached this goal. Well done.", tips: [] };
  }

  if (analysis.isOverdue) {
    return {
      headline: `The target date has passed and ${money(goal.remainingAmount)} is still to save.`,
      tips: ["Edit the goal and choose a new target date to get a fresh monthly amount."],
    };
  }

  const { required } = analysis;
  const gap = Math.max(toMinor(required) - toMinor(pace), 0) / 100;
  const tips = [];
  let headline;

  if (entriesCount === 0 || pace === 0) {
    headline = `Nothing saved recently. Saving ${money(required)} a month would get you there on time.`;
  } else if (gap === 0) {
    headline = `At ${money(pace)} a month you will finish on time.`;
  } else {
    const { finishDay, targetDay } = forecastGoal(asEngineGoal(goal), pace, today);
    const late = finishDay && targetDay ? Math.round((stamp(finishDay) - stamp(targetDay)) / DAY_MS) : null;
    headline =
      late === null || late <= 0
        ? `At ${money(pace)} a month you are close. An extra ${money(gap)} a month puts you back on time.`
        : `At ${money(pace)} a month you will finish about ${describeLate(late)} late. An extra ${money(gap)} a month puts you back on time.`;
  }

  if (analysis.status === "unrealistic" && analysis.alternatives) {
    const { extendToMonths, reduceTargetTo } = analysis.alternatives;
    tips.push(
      `This needs more than you have spare each month (${money(analysis.free)}). Moving the date out to ${monthsText(extendToMonths)} would make it comfortable, or lower the target to ${money(reduceTargetTo)}.`
    );
  } else if (analysis.status === "tight" && analysis.alternatives) {
    tips.push(
      `This takes ${Math.round(analysis.ratio * 100)}% of your spare money. Moving the date out to ${monthsText(analysis.alternatives.extendToMonths)} would make it comfortable.`
    );
  } else if (analysis.status === "unknown") {
    tips.push("Import a bank statement and we can check whether this fits your spending.");
  } else if (gap > 0) {
    const waiting = saveByWaiting(goal, today);
    if (waiting) tips.push(`Moving the date out by 1 month drops it to ${money(waiting.required)} a month.`);
  }

  if (gap > 0) {
    const trim = trimTip(surplus, money);
    if (trim) tips.push(trim);
  }

  return { headline, tips: tips.slice(0, 3) };
};

const PRIORITY_RANK = { critical: 0, high: 1, medium: 2, low: 3 };

// Across all open goals. `rows` are { goal, analysis }.
export const overviewAdvice = ({ rows, neededTotal, health, surplus, today, money }) => {
  if (rows.length === 0) return null;

  const count = `${rows.length} ${rows.length === 1 ? "goal needs" : "goals need"}`;
  const headline =
    health.status === "unknown"
      ? `Your ${count} ${money(neededTotal)} a month. Import a bank statement and we can check that against your spending.`
      : `Your ${count} ${money(neededTotal)} a month, ${Math.round(health.ratio * 100)}% of your ${money(surplus.averageSurplus)} average spare money.${
          health.status === "tight" ? " One unexpected bill could knock you off track." : ""
        }`;

  const tips = [];

  if (rows.length > 1) {
    const first = [...rows].sort(
      (a, b) =>
        PRIORITY_RANK[a.goal.priority] - PRIORITY_RANK[b.goal.priority] ||
        (Date.parse(a.goal.targetDate) || Infinity) - (Date.parse(b.goal.targetDate) || Infinity)
    )[0];
    tips.push(`Fund ${first.goal.name} first. It is your most important goal and is due soonest of that priority.`);
  }

  if (health.status === "tight" || health.status === "unrealistic") {
    const biggest = [...rows].sort((a, b) => toMinor(b.analysis.required ?? 0) - toMinor(a.analysis.required ?? 0))[0];
    const waiting = saveByWaiting(biggest.goal, today);
    if (waiting) tips.push(`Move the ${biggest.goal.name} deadline by 1 month to drop ${money(waiting.saving)} a month.`);

    const trim = trimTip(surplus, money);
    if (trim) tips.push(trim);
  }

  return { headline, tips: tips.slice(0, 3) };
};
