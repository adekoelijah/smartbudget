// Pure rules for the savings challenges page.

import { fromMinor, subtractMoney, sumMoney, toMinor } from "../../../../utils/money";

export const TYPES = Object.freeze([
  { id: "fixed_amount", label: "Fixed amount", help: "Save a set total by the end date." },
  { id: "incremental", label: "Step up", help: "Start small and add a little more each period." },
  { id: "percentage", label: "Share of income", help: "Put aside a percentage of what you earn." },
  { id: "no_spend", label: "No spend", help: "Cut optional spending and keep the difference." },
  { id: "streak", label: "Streak", help: "Save every period without missing one." },
  { id: "custom", label: "Custom", help: "Your own rules." },
]);

export const FREQUENCIES = Object.freeze([
  { id: "daily", label: "Daily", unit: "day", days: 1 },
  { id: "weekly", label: "Weekly", unit: "week", days: 7 },
  { id: "biweekly", label: "Every 2 weeks", unit: "2 weeks", days: 14 },
  { id: "monthly", label: "Monthly", unit: "month", days: 30 },
]);

export const DIFFICULTIES = Object.freeze(["beginner", "intermediate", "advanced", "expert"]);

export const TABS = Object.freeze([
  { id: "all", label: "All", statuses: null },
  { id: "active", label: "Active", statuses: ["active"] },
  { id: "paused", label: "Paused", statuses: ["paused"] },
  { id: "draft", label: "Drafts", statuses: ["draft"] },
  { id: "finished", label: "Finished", statuses: ["completed", "failed", "expired", "cancelled"] },
]);

export const STATUS_META = Object.freeze({
  draft: { label: "Draft", badge: "bg-slate-100 text-slate-600", bar: "stroke-slate-400" },
  active: { label: "Active", badge: "bg-blue-50 text-blue-700", bar: "stroke-blue-600" },
  paused: { label: "Paused", badge: "bg-amber-50 text-amber-700", bar: "stroke-amber-500" },
  completed: { label: "Completed", badge: "bg-emerald-50 text-emerald-700", bar: "stroke-emerald-500" },
  failed: { label: "Failed", badge: "bg-red-50 text-red-700", bar: "stroke-red-400" },
  expired: { label: "Expired", badge: "bg-slate-100 text-slate-600", bar: "stroke-slate-400" },
  cancelled: { label: "Cancelled", badge: "bg-slate-100 text-slate-600", bar: "stroke-slate-400" },
});

export const typeLabel = (id) => TYPES.find((type) => type.id === id)?.label ?? "Challenge";

export const frequencyOf = (challenge) =>
  FREQUENCIES.find(({ id }) => id === challenge.frequency?.type) ?? null;

// Challenge dates are calendar days, so they are compared as YYYY-MM-DD.
export const toDateInput = (date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, "0"))
    .join("-");

const dayNumber = (value) => Date.parse(`${String(value).slice(0, 10)}T00:00:00Z`) / 864e5;

export const formatDay = (value) => {
  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
};

// Days after today until the end date: 0 means it ends today, negative means over.
export const daysLeft = (challenge, now = new Date()) =>
  dayNumber(challenge.endDate) - dayNumber(toDateInput(now));

export const describeTiming = (challenge, now = new Date()) => {
  if (!["active", "paused", "draft"].includes(challenge.status)) return `End date ${formatDay(challenge.endDate)}`;

  const left = daysLeft(challenge, now);
  if (left < 0) return "End date passed";
  if (left === 0) return "Ends today";

  return left === 1 ? "1 day left" : `${left} days left`;
};

// What still needs saving each period to finish on time, or null if not useful.
export const amountPerPeriod = (challenge, now = new Date()) => {
  const frequency = frequencyOf(challenge);
  const remaining = subtractMoney(challenge.target?.targetAmount, challenge.progress?.contributedAmount);

  if (!frequency || !["active", "draft"].includes(challenge.status)) return null;
  if (daysLeft(challenge, now) < 0 || remaining <= 0) return null;

  const from = Math.max(dayNumber(toDateInput(now)), dayNumber(challenge.startDate));
  const periods = Math.max(1, Math.ceil((dayNumber(challenge.endDate) - from + 1) / frequency.days));

  // Rounded up to the kobo so the periods add up to at least the target.
  return { amount: fromMinor(Math.ceil(toMinor(remaining) / periods)), unit: frequency.unit };
};

// Only the actions the server will accept for this challenge.
export const availableActions = (challenge, now = new Date()) => {
  const reached = toMinor(challenge.progress?.contributedAmount) >= toMinor(challenge.target?.targetAmount);
  const complete = reached || challenge.allowEarlyCompletion !== false ? ["complete"] : [];

  switch (challenge.status) {
    case "draft":
      return [...(daysLeft(challenge, now) < 0 ? [] : ["activate"]), "delete"];
    case "active":
      return ["pause", ...complete, "cancel"];
    case "paused":
      return ["resume", ...complete, "cancel"];
    default:
      return ["delete"];
  }
};

export const summarize = (challenges) => {
  const running = challenges.filter(({ status }) => status === "active" || status === "paused");
  const inNaira = running.filter(({ currency }) => (currency || "NGN") === "NGN");

  return {
    active: challenges.filter(({ status }) => status === "active").length,
    completed: challenges.filter(({ status }) => status === "completed").length,
    saved: sumMoney(inNaira, (item) => item.progress?.contributedAmount),
    target: sumMoney(inNaira, (item) => item.target?.targetAmount),
    otherCurrencies: running.length - inNaira.length,
  };
};

export const filterByTab = (challenges, tabId) => {
  const statuses = TABS.find(({ id }) => id === tabId)?.statuses;
  return statuses ? challenges.filter(({ status }) => statuses.includes(status)) : challenges;
};

export const newForm = (now = new Date()) => ({
  name: "",
  description: "",
  challengeType: "fixed_amount",
  difficulty: "beginner",
  targetAmount: "",
  percentage: "",
  startingAmount: "",
  incrementAmount: "",
  frequency: "weekly",
  startDate: toDateInput(now),
  endDate: toDateInput(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 30)),
  allowEarlyCompletion: true,
  startNow: true,
});

const readAmount = (value) => {
  const text = String(value ?? "").replace(/,/g, "").trim();
  return /^\d+(\.\d{1,2})?$/.test(text) && Number(text) <= 1e12 ? Number(text) : null;
};

export const parseForm = (form, now = new Date()) => {
  const errors = {};
  const target = {};

  const amountField = (name, message) => {
    const value = readAmount(form[name]);
    if (value === null || value <= 0) errors[name] = message;
    else target[name] = value;
  };

  const name = form.name.trim();
  if (name.length < 2) errors.name = "Enter a name of at least 2 characters.";

  amountField("targetAmount", "Enter an amount above zero, with at most 2 decimal places.");

  if (form.challengeType === "percentage") {
    amountField("percentage", "Enter a percentage above 0 and up to 100.");
    if (target.percentage > 100) errors.percentage = "Enter a percentage above 0 and up to 100.";
  }

  if (form.challengeType === "incremental") {
    amountField("startingAmount", "Enter the first amount.");
    amountField("incrementAmount", "Enter how much to add each period.");
  }

  if (!form.startDate) errors.startDate = "Choose a start date.";
  if (!form.endDate) errors.endDate = "Choose an end date.";
  else if (form.endDate < form.startDate) errors.endDate = "The end date cannot be before the start date.";
  else if (form.endDate < toDateInput(now)) errors.endDate = "The end date cannot be in the past.";

  return {
    errors,
    isValid: Object.keys(errors).length === 0,
    startNow: form.startNow,
    payload: {
      name,
      description: form.description.trim(),
      challengeType: form.challengeType,
      difficulty: form.difficulty,
      currency: "NGN",
      target,
      frequency: { type: form.frequency },
      startDate: form.startDate,
      endDate: form.endDate,
      allowEarlyCompletion: form.allowEarlyCompletion,
    },
  };
};
