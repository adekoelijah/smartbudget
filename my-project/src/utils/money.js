// Amounts are in naira. All arithmetic goes through integer kobo so that
// totals do not drift. Mirrors smartbudget-backend/src/utils/money.js.

export const toMinor = (value) => {
  const number = Number(value || 0);
  return Number.isFinite(number) ? Math.round(number * 100) : 0;
};

export const fromMinor = (minor) => minor / 100;

export const addMoney = (...values) =>
  fromMinor(values.reduce((total, value) => total + toMinor(value), 0));

export const subtractMoney = (a, b) => fromMinor(toMinor(a) - toMinor(b));

export const sumMoney = (items, pick = (item) => item) =>
  fromMinor(items.reduce((total, item) => total + toMinor(pick(item)), 0));
