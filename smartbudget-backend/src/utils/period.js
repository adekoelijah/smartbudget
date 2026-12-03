// Calendar-month helpers for budgets and trends, in the user's timezone.

export const DEFAULT_TIMEZONE = "Africa/Lagos";
const DAY_MS = 24 * 60 * 60 * 1000;

export const safeTimezone = (timezone) => {
  try {
    if (!timezone) return DEFAULT_TIMEZONE;
    new Intl.DateTimeFormat("en-US", { timeZone: timezone });
    return timezone;
  } catch {
    return DEFAULT_TIMEZONE;
  }
};

// A date-only input ("2026-12-01") is stored as UTC midnight and means that
// calendar day for the user, whatever their offset.
const isDateOnly = (date) => date.getTime() % DAY_MS === 0;

export const monthKey = (value, timezone = DEFAULT_TIMEZONE) => {
  const date = new Date(value);
  if (isDateOnly(date)) return date.toISOString().slice(0, 7);

  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: safeTimezone(timezone),
      year: "numeric",
      month: "2-digit",
    })
      .formatToParts(date)
      .map((part) => [part.type, part.value]),
  );
  return `${parts.year}-${parts.month}`;
};

export const previousMonthKey = (key) => {
  const [year, month] = key.split("-").map(Number);
  return new Date(Date.UTC(year, month - 2, 1)).toISOString().slice(0, 7);
};

// A UTC range that contains the whole month in every timezone. Filter the
// results with monthKey() for the exact boundary.
export const monthSearchRange = (key) => {
  const [year, month] = key.split("-").map(Number);
  return {
    $gte: new Date(Date.UTC(year, month - 1, 1) - 2 * DAY_MS),
    $lt: new Date(Date.UTC(year, month, 1) + 2 * DAY_MS),
  };
};

export const monthLabel = (key) =>
  new Date(`${key}-01T00:00:00Z`).toLocaleString("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
