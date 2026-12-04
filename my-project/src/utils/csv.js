// Leading characters that spreadsheet programs treat as the start of a formula.
const FORMULA_PREFIX = /^[=+\-@\t\r]/;

export const csvCell = (value) => {
  if (typeof value === "number") return String(value);
  let text = String(value ?? "");
  if (FORMULA_PREFIX.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
};

export const csvRow = (values) => values.map(csvCell).join(",");

export const toCsv = (rows) => rows.map(csvRow).join("\n");
