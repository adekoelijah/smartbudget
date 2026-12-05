export const MAX_AMOUNT = 1_000_000_000_000;

// Typed money: digits with optional grouping commas and at most 2 decimals.
export const parseAmount = (text) => {
  const cleaned = String(text).replaceAll(",", "").trim();
  return /^\d+(\.\d{1,2})?$/.test(cleaned) ? Number(cleaned) : NaN;
};
