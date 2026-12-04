/* =========================================================
   SAVINGS GOAL UTILITIES
   Pure functions only — no React — so they are easy to test.

   Money rule: all arithmetic is done in integer MINOR units
   (kobo, cents). Major-unit numbers are only produced for
   display and for pre-filling forms.
========================================================= */

export const DEFAULT_CURRENCY = "NGN";
export const DEFAULT_LOCALE = "en-NG";

export const GOAL_STATUSES = [
  "active",
  "completed",
  "paused",
  "cancelled",
  "expired",
];

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/* ---------------------------------------------------------
   Currency helpers (cached — Intl constructors are slow)
--------------------------------------------------------- */

const currencyFormatterCache = new Map();
const minorDigitsCache = new Map();

export const normalizeCurrency = (value) => {
  const code = String(value ?? "").trim().toUpperCase();
  return /^[A-Z]{3}$/.test(code) ? code : DEFAULT_CURRENCY;
};

/** Decimal places a currency uses (NGN/USD → 2, JPY → 0). */
export const getMinorDigits = (currency) => {
  const code = normalizeCurrency(currency);

  if (!minorDigitsCache.has(code)) {
    let digits = 2;
    try {
      digits = new Intl.NumberFormat("en", {
        style: "currency",
        currency: code,
      }).resolvedOptions().maximumFractionDigits;
    } catch {
      // Unknown currency code — fall back to 2 decimals.
    }
    minorDigitsCache.set(code, digits);
  }

  return minorDigitsCache.get(code);
};

const getCurrencyFormatter = (currency) => {
  const code = normalizeCurrency(currency);

  if (!currencyFormatterCache.has(code)) {
    let formatter = null;
    try {
      formatter = new Intl.NumberFormat(DEFAULT_LOCALE, {
        style: "currency",
        currency: code,
      });
    } catch {
      formatter = null;
    }
    currencyFormatterCache.set(code, formatter);
  }

  return currencyFormatterCache.get(code);
};

/* ---------------------------------------------------------
   Number parsing
--------------------------------------------------------- */

/**
 * Accepts numbers, numeric strings, MongoDB Decimal128
 * ({ $numberDecimal }), { amount } objects and objects with a
 * numeric toString(). Returns a finite number or 0.
 */
export const toFiniteNumber = (value) => {
  if (value === null || value === undefined || value === "") {
    return 0;
  }

  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }

  if (typeof value === "string") {
    const parsed = Number(value.trim());
    return Number.isFinite(parsed) ? parsed : 0;
  }

  if (typeof value === "object") {
    if ("$numberDecimal" in value) {
      return toFiniteNumber(value.$numberDecimal);
    }
    if ("amount" in value) {
      return toFiniteNumber(value.amount);
    }
    if (typeof value.toString === "function") {
      const parsed = Number(value.toString());
      return Number.isFinite(parsed) ? parsed : 0;
    }
  }

  return 0;
};

/** Major units (e.g. 1500.75 naira) → integer minor units (150075 kobo). */
export const toMinorUnits = (value, currency = DEFAULT_CURRENCY) => {
  const factor = 10 ** getMinorDigits(currency);
  return Math.round(toFiniteNumber(value) * factor);
};

/** Integer minor units → major-unit number (display / form prefill only). */
export const fromMinorUnits = (minor, currency = DEFAULT_CURRENCY) => {
  const factor = 10 ** getMinorDigits(currency);
  return minor / factor;
};

/* ---------------------------------------------------------
   Formatting
--------------------------------------------------------- */

export const formatMoney = (minor, currency = DEFAULT_CURRENCY) => {
  const code = normalizeCurrency(currency);
  const amount = fromMinorUnits(
    Number.isFinite(minor) ? minor : 0,
    code
  );
  const formatter = getCurrencyFormatter(code);

  if (formatter) {
    return formatter.format(amount);
  }

  return `${code} ${amount.toFixed(getMinorDigits(code))}`;
};

/**
 * Floors the percentage so a goal never shows "100%"
 * until it is actually complete (99.6% → "99%").
 */
export const formatPercent = (value) => {
  const safe = Number.isFinite(value) ? value : 0;
  return `${Math.min(100, Math.max(0, Math.floor(safe)))}%`;
};

/* ---------------------------------------------------------
   Dates
   Target dates are calendar dates, not moments in time.
--------------------------------------------------------- */

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;
const UTC_MIDNIGHT = /^(\d{4})-(\d{2})-(\d{2})T00:00:00(?:\.000)?Z$/;

/**
 * Returns { year, month (0-11), day } or null.
 * "2026-12-31" and "2026-12-31T00:00:00.000Z" (how MongoDB stores
 * date-only values) both mean 31 Dec in every time zone. Any other
 * timestamp uses the user's local calendar day.
 */
export const parseCalendarDate = (value) => {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  if (typeof value === "string") {
    const match =
      value.match(DATE_ONLY) ?? value.match(UTC_MIDNIGHT);

    if (match) {
      const [, y, m, d] = match.map(Number);
      return { year: y, month: m - 1, day: d };
    }
  }

  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return {
    year: date.getFullYear(),
    month: date.getMonth(),
    day: date.getDate(),
  };
};

const dateFormatter = new Intl.DateTimeFormat(DEFAULT_LOCALE, {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export const formatTargetDate = (value) => {
  if (value === null || value === undefined || value === "") {
    return "No target date";
  }

  const parts = parseCalendarDate(value);

  if (!parts) {
    return "Invalid date";
  }

  return dateFormatter.format(
    new Date(Date.UTC(parts.year, parts.month, parts.day))
  );
};

/**
 * Whole calendar days from today to the target date.
 * Negative = overdue, 0 = due today, null = no/invalid date.
 * Uses UTC day numbers so daylight-saving shifts can't cause off-by-one.
 */
export const getDaysRemaining = (value, now = new Date()) => {
  const target = parseCalendarDate(value);

  if (!target) {
    return null;
  }

  const targetDay = Date.UTC(target.year, target.month, target.day);
  const today = Date.UTC(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );

  return Math.round((targetDay - today) / MS_PER_DAY);
};

/* ---------------------------------------------------------
   Errors
--------------------------------------------------------- */

export const getErrorMessage = (error) => {
  const fallback = "Something went wrong. Please try again.";

  if (!error) {
    return "";
  }

  if (typeof error === "string") {
    return error;
  }

  const message =
    error?.response?.data?.message ??
    error?.response?.data?.error ??
    error?.message;

  return typeof message === "string" && message.trim()
    ? message
    : fallback;
};

/* ---------------------------------------------------------
   Goal normalisation
   Turns whatever shape the API returns into one predictable shape.
--------------------------------------------------------- */

export const getGoalId = (goal) => {
  const id = goal?._id ?? goal?.id ?? goal?.goalId;

  if (id === null || id === undefined || id === "") {
    return null;
  }

  return String(id);
};

const pickFirstDefined = (...values) =>
  values.find((value) => value !== undefined && value !== null);

export const normalizeGoal = (goal) => {
  const goalId = getGoalId(goal);

  if (!goalId) {
    return null;
  }

  const currency = normalizeCurrency(
    pickFirstDefined(goal.currency, goal.target?.currency)
  );

  const targetMinor = Math.max(
    0,
    toMinorUnits(
      pickFirstDefined(
        goal.targetAmount,
        goal.target?.amount,
        goal.target?.targetAmount,
        goal.amount
      ),
      currency
    )
  );

  const savedMinor = Math.max(
    0,
    toMinorUnits(
      pickFirstDefined(
        goal.currentAmount,
        goal.savedAmount,
        goal.amountSaved,
        goal.progressAmount,
        goal.progress?.currentAmount,
        goal.progress?.savedAmount
      ),
      currency
    )
  );

  // Always derived from target & saved so the three numbers on a
  // card can never disagree with each other.
  const remainingMinor = Math.max(0, targetMinor - savedMinor);

  let progress;
  if (targetMinor > 0) {
    progress = Math.min(100, (savedMinor / targetMinor) * 100);
  } else {
    const explicit = pickFirstDefined(
      goal.progressPercentage,
      goal.progress?.percentage,
      typeof goal.progress === "number" ? goal.progress : undefined
    );
    progress = Math.min(100, Math.max(0, toFiniteNumber(explicit)));
  }

  const rawStatus = String(goal.status ?? "active").trim().toLowerCase();
  const status = GOAL_STATUSES.includes(rawStatus) ? rawStatus : "active";

  return {
    ...goal,
    goalId,
    currency,
    status,
    targetDate: pickFirstDefined(goal.targetDate, goal.target?.targetDate) ?? null,
    progress,
    // Integer minor units — use these for any calculation.
    targetMinor,
    savedMinor,
    remainingMinor,
    // Major-unit numbers kept for existing forms (e.g. Edit modal prefill).
    targetAmount: fromMinorUnits(targetMinor, currency),
    savedAmount: fromMinorUnits(savedMinor, currency),
    remainingAmount: fromMinorUnits(remainingMinor, currency),
  };
};

export const normalizeGoals = (goals) => {
  if (!Array.isArray(goals)) {
    return [];
  }

  const seen = new Set();
  const result = [];

  for (const goal of goals) {
    const normalized = normalizeGoal(goal);

    // Skip invalid goals and duplicate IDs (duplicate React keys break rendering).
    if (normalized && !seen.has(normalized.goalId)) {
      seen.add(normalized.goalId);
      result.push(normalized);
    }
  }

  return result;
};

/* ---------------------------------------------------------
   Summary
--------------------------------------------------------- */

/**
 * Totals exclude cancelled goals: money the user has stopped
 * saving toward shouldn't inflate their targets.
 * Overall progress is weighted by amount (total saved ÷ total target),
 * so a ₦10m goal counts more than a ₦10k one.
 */
export const summarizeGoals = (goals) => {
  let activeGoals = 0;
  let completedGoals = 0;
  let totalTargetMinor = 0;
  let totalSavedMinor = 0;
  let cappedSavedMinor = 0;
  let progressSum = 0;
  let countedGoals = 0;
  const currencies = new Set();

  for (const goal of goals) {
    if (goal.status === "active") activeGoals += 1;
    if (goal.status === "completed") completedGoals += 1;
    if (goal.status === "cancelled") continue;

    countedGoals += 1;
    currencies.add(goal.currency);
    totalTargetMinor += goal.targetMinor;
    totalSavedMinor += goal.savedMinor;
    // For progress, money saved beyond a goal's target must not
    // make up for another goal that is behind.
    cappedSavedMinor += Math.min(goal.savedMinor, goal.targetMinor);
    progressSum += goal.progress;
  }

  const hasSingleCurrency = currencies.size <= 1;
  const currency = hasSingleCurrency
    ? ([...currencies][0] ?? DEFAULT_CURRENCY)
    : null;

  let overallProgress = 0;
  if (hasSingleCurrency && totalTargetMinor > 0) {
    overallProgress = (cappedSavedMinor / totalTargetMinor) * 100;
  } else if (countedGoals > 0) {
    // Mixed currencies can't be added together, so fall back to a simple average.
    overallProgress = progressSum / countedGoals;
  }

  return {
    totalGoals: goals.length,
    activeGoals,
    completedGoals,
    hasSingleCurrency,
    currency,
    totalTargetMinor: hasSingleCurrency ? totalTargetMinor : null,
    totalSavedMinor: hasSingleCurrency ? totalSavedMinor : null,
    overallProgress,
  };
};