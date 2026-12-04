// Amounts are stored in major units (naira). All arithmetic goes through
// integer minor units (kobo) so that totals do not drift.

export const MAX_AMOUNT = 1_000_000_000_000;

export const toMinor = (value) => Math.round(Number(value || 0) * 100);

export const fromMinor = (minor) => minor / 100;

export const addMoney = (...values) =>
  fromMinor(values.reduce((total, value) => total + toMinor(value), 0));

export const subtractMoney = (a, b) => fromMinor(toMinor(a) - toMinor(b));

export const sumMoney = (items, pick = (item) => item) =>
  fromMinor(items.reduce((total, item) => total + toMinor(pick(item)), 0));

export const roundMoney = (value) => fromMinor(toMinor(value));

export const isValidAmount = (value, { allowZero = false } = {}) =>
  Number.isFinite(value) &&
  (allowZero ? value >= 0 : value > 0) &&
  value <= MAX_AMOUNT &&
  Number(value.toFixed(2)) === value;
