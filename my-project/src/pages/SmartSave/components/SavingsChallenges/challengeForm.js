// Rules for creating a challenge. The server checks the same things.

import { stepUpTotal, periodStarts } from "./challengeSchedule";
import { toDateInput } from "./challengeView";
import { toMinor, fromMinor } from "../../../../utils/money";

export const CREATE_TYPES = Object.freeze([
  { id: "fixed_amount", label: "Save a set amount", help: "The target is split evenly across every period." },
  { id: "incremental", label: "Step up", help: "Start small and save a little more each period." },
]);

// Starting points, so nobody faces a blank form.
export const STARTERS = Object.freeze([
  { id: "sprint", name: "14-day sprint", days: 14, frequency: "daily", challengeType: "fixed_amount", difficulty: "intermediate", blurb: "A short daily push." },
  { id: "boost", name: "30-day boost", days: 30, frequency: "weekly", challengeType: "fixed_amount", difficulty: "beginner", blurb: "Save every week for a month." },
  { id: "stepup", name: "8-week step-up", days: 56, frequency: "weekly", challengeType: "incremental", difficulty: "intermediate", blurb: "Save a little more each week." },
  { id: "habit", name: "90-day habit", days: 90, frequency: "biweekly", challengeType: "fixed_amount", difficulty: "beginner", blurb: "Every two weeks for three months." },
]);

export const LENGTHS = Object.freeze([14, 30, 60, 90]);
export const MAX_DAYS = 366;

const DAY_MS = 864e5;
const parseDay = (value) => Date.parse(`${value}T00:00:00Z`);

// The last day of a challenge that lasts `days` days from `start`, both counted.
export const endDateFor = (start, days) => new Date(parseDay(start) + (days - 1) * DAY_MS).toISOString().slice(0, 10);

export const lengthInDays = (start, end) => Math.round((parseDay(end) - parseDay(start)) / DAY_MS) + 1;

export const readAmount = (value) => {
  const text = String(value ?? "").replace(/,/g, "").trim();
  return /^\d+(\.\d{1,2})?$/.test(text) && Number(text) <= 1e12 ? Number(text) : null;
};

export const applyStarter = (values, starter, now = new Date()) => ({
  ...values,
  starter: starter.id,
  name: values.name || starter.name,
  challengeType: starter.challengeType,
  frequency: starter.frequency,
  difficulty: starter.difficulty,
  endDate: endDateFor(values.startDate || toDateInput(now), starter.days),
});

export const newForm = (now = new Date()) => {
  const startDate = toDateInput(now);
  return applyStarter(
    { name: "", goalId: "", targetAmount: "", startingAmount: "", incrementAmount: "", startDate, startNow: true },
    STARTERS[1],
    now
  );
};

// A new challenge like an old one, starting today and lasting as long.
export const repeatForm = (challenge, now = new Date()) => {
  const startDate = toDateInput(now);
  const days = Math.max(2, lengthInDays(challenge.startDate.slice(0, 10), challenge.endDate.slice(0, 10)));
  const target = challenge.target ?? {};

  return {
    starter: "",
    name: challenge.name,
    goalId: String(challenge.savingGoal ?? ""),
    challengeType: challenge.challengeType === "incremental" ? "incremental" : "fixed_amount",
    difficulty: challenge.difficulty ?? "beginner",
    targetAmount: String(target.targetAmount ?? ""),
    startingAmount: target.startingAmount ? String(target.startingAmount) : "",
    incrementAmount: target.incrementAmount ? String(target.incrementAmount) : "",
    frequency: challenge.frequency?.type ?? "weekly",
    startDate,
    endDate: endDateFor(startDate, Math.min(days, MAX_DAYS)),
    startNow: true,
  };
};

// The challenge as the schedule rules read it, or null while the dates are unusable.
export const draftChallenge = (values) => {
  if (!values.startDate || !values.endDate || values.endDate < values.startDate) return null;

  const base = { challengeType: values.challengeType, startDate: values.startDate, endDate: values.endDate, frequency: { type: values.frequency } };
  const periods = periodStarts(base).length;

  if (values.challengeType === "incremental") {
    const first = readAmount(values.startingAmount);
    const step = readAmount(values.incrementAmount);
    const valid = first > 0 && step > 0;
    return { ...base, target: { targetAmount: valid ? stepUpTotal(first, step, periods) : 0, startingAmount: first ?? 0, incrementAmount: step ?? 0 } };
  }

  return { ...base, target: { targetAmount: readAmount(values.targetAmount) ?? 0 } };
};

// What each suggested share of a goal's remaining amount comes to, rounded up to the kobo.
export const targetSuggestions = (remaining) =>
  [25, 50, 100].map((percent) => ({ percent, amount: fromMinor(Math.ceil((toMinor(remaining) * percent) / 100)) })).filter(({ amount }) => amount > 0);

export const parseForm = (values, now = new Date()) => {
  const errors = {};
  const today = toDateInput(now);
  const name = values.name.trim();
  const draft = draftChallenge(values);
  const isStepUp = values.challengeType === "incremental";

  if (name.length < 2) errors.name = "Enter a name of at least 2 characters.";
  if (!values.goalId) errors.goalId = "Choose the goal this challenge will save towards.";

  if (isStepUp) {
    if (!(readAmount(values.startingAmount) > 0)) errors.startingAmount = "Enter the first amount.";
    if (!(readAmount(values.incrementAmount) > 0)) errors.incrementAmount = "Enter how much to add each period.";
  } else if (!(readAmount(values.targetAmount) > 0)) {
    errors.targetAmount = "Enter an amount above zero, with at most 2 decimal places.";
  }

  if (!values.startDate) errors.startDate = "Choose a start date.";
  else if (values.startDate < today) errors.startDate = "The start date cannot be in the past.";

  if (!values.endDate) errors.endDate = "Choose an end date.";
  else if (values.endDate < values.startDate) errors.endDate = "The end date cannot be before the start date.";
  else if (lengthInDays(values.startDate, values.endDate) > MAX_DAYS) errors.endDate = "A challenge can last up to a year.";
  else if (draft && periodStarts(draft).length < 2) errors.endDate = "Make it long enough for at least 2 saving periods.";

  const isValid = Object.keys(errors).length === 0;
  const target = draft?.target ?? {};

  return {
    errors,
    isValid,
    startNow: values.startNow,
    payload: isValid
      ? {
          name,
          description: "",
          challengeType: values.challengeType,
          difficulty: values.difficulty,
          currency: "NGN",
          target: isStepUp ? { targetAmount: target.targetAmount, startingAmount: target.startingAmount, incrementAmount: target.incrementAmount } : { targetAmount: target.targetAmount },
          frequency: { type: values.frequency },
          startDate: values.startDate,
          endDate: values.endDate,
          savingGoal: values.goalId,
          // Money must really be saved: a challenge cannot be marked done early.
          allowEarlyCompletion: false,
        }
      : null,
  };
};
