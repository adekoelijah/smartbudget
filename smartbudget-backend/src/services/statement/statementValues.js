// Reading the dates, amounts and narrations banks print. Day-first dates are the
// norm for Nigerian banks.
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const DAY_MS = 24 * 60 * 60 * 1000;
export const TITLE_LIMIT = 120;

// "2026-02-30" is not a day.
export const toDay = (year, month, day) => {
  const date = new Date(Date.UTC(year, month - 1, day));
  const real = date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return real && year >= 2000 ? date.toISOString().slice(0, 10) : null;
};

const fullYear = (text) => (text.length === 2 ? 2000 + Number(text) : Number(text));

const NUMERIC = /^(\d{1,2})[/\-. ](\d{1,2})[/\-. ](\d{4}|\d{2})(?!\d)/;
const ISO = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?!\d)/;
const DAY_NAME = /^(\d{1,2})[/\-. ]+([a-z]{3,9})[/\-. ,]+(\d{4}|\d{2})(?!\d)/i;
const NAME_DAY = /^([a-z]{3,9})[. ]+(\d{1,2})[, ]+(\d{4})(?!\d)/i;

const monthNumber = (name) => MONTHS.indexOf(name.slice(0, 3).toLowerCase()) + 1;

// Month-first is used only when the file itself proves it.
export const isMonthFirst = (values) => {
  const pairs = values.map((value) => NUMERIC.exec(String(value).trim())).filter(Boolean);
  return pairs.some((match) => Number(match[2]) > 12) && !pairs.some((match) => Number(match[1]) > 12);
};

export const parseDay = (value, { monthFirst = false } = {}) => {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value.toISOString().slice(0, 10);
  // Excel stores a date as days since the end of 1899.
  if (typeof value === "number") {
    return value > 36_000 && value < 80_000 ? new Date(Date.UTC(1899, 11, 30) + Math.floor(value) * DAY_MS).toISOString().slice(0, 10) : null;
  }

  const text = String(value ?? "").trim();
  let match = ISO.exec(text);
  if (match) return toDay(Number(match[1]), Number(match[2]), Number(match[3]));
  match = NUMERIC.exec(text);
  if (match) {
    const [day, month] = monthFirst ? [match[2], match[1]] : [match[1], match[2]];
    return toDay(fullYear(match[3]), Number(month), Number(day));
  }
  match = DAY_NAME.exec(text);
  if (match) return toDay(fullYear(match[3]), monthNumber(match[2]), Number(match[1]));
  match = NAME_DAY.exec(text);
  return match ? toDay(Number(match[3]), monthNumber(match[1]), Number(match[2])) : null;
};

// Returns null for an empty cell, NaN-valued minor for one that is not money.
export const parseMoney = (value) => {
  if (typeof value === "number") return { minor: Math.round(Math.abs(value) * 100), negative: value < 0, direction: null };

  let text = String(value ?? "").trim();
  if (!text || /^-+$/.test(text)) return null;

  const suffix = /\s*(dr|cr)\.?$/i.exec(text);
  if (suffix) text = text.slice(0, suffix.index);
  text = text.replace(/ngn|₦|[,\s+]/gi, "").replace(/^(-?)N(?=\d)/, "$1");

  const negative = /^\(.*\)$|^-|-$/.test(text);
  text = text.replace(/^[(-]+|[)-]+$/g, "");

  return {
    minor: /^(\d+(\.\d*)?|\.\d+)$/.test(text) ? Math.round(Number(text) * 100) : NaN,
    negative,
    direction: suffix ? suffix[1].toLowerCase() : null,
  };
};

// Narrations carry account, card and phone numbers that the app has no use for.
export const cleanTitle = (value) => {
  const text = String(value ?? "")
    .replace(/\p{Cc}+/gu, " ")
    .replace(/\d{7,}/g, (digits) => `••••${digits.slice(-4)}`)
    .replace(/\s+/g, " ")
    .trim();

  if (!text) return "Bank transaction";
  return text.length > TITLE_LIMIT ? `${text.slice(0, TITLE_LIMIT - 1)}…` : text;
};
