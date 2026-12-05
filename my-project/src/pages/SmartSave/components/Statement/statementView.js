// Page rules for the uploaded statement: which file is accepted, which rows are
// analysed, and which are still to be imported.

export const MAX_FILE_BYTES = 2 * 1024 * 1024;

// The server checks the content; this saves an upload that cannot succeed.
export const checkFile = (file) => {
  if (!file) return "Choose a statement file.";
  if (/\.pdf$/i.test(file.name)) return "PDF statements are not supported yet. In your banking app, export the statement as CSV or Excel.";
  if (!/\.(csv|xlsx|txt)$/i.test(file.name)) return "Choose a CSV or Excel (.xlsx) file.";
  if (file.size > MAX_FILE_BYTES) return "Choose a file smaller than 2 MB. Export a shorter period if yours is larger.";
  if (!file.size) return "This file is empty.";
  return "";
};

export const toRows = (rows) => rows.map((row, index) => ({ ...row, id: index, included: true }));

export const includedRows = (rows) => rows.filter(({ included }) => included);

export const rowsToImport = (rows) => rows.filter(({ included, alreadyRecorded }) => included && !alreadyRecorded);

export const toImportPayload = (rows) => rowsToImport(rows).map(({ date, title, amount, type, category }) => ({ date, title, amount, type, category }));

export const SHOW = Object.freeze([
  { id: "all", label: "All", test: () => true },
  { id: "in", label: "Money in", test: ({ type }) => type === "income" },
  { id: "out", label: "Money out", test: ({ type }) => type === "expense" },
  { id: "new", label: "Not yet recorded", test: ({ alreadyRecorded }) => !alreadyRecorded },
]);

export const readShow = (params) => SHOW.find(({ id }) => id === params.get("show")) ?? SHOW[0];

const month = (key, options) => new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(new Date(`${key}-01T00:00:00Z`));

export const monthName = (key) => month(key, { month: "short", year: "numeric" });

export const dayName = (date) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

// The shape the cash flow chart takes.
export const toBuckets = (months) =>
  months.slice(-12).map(({ key, full, income, expense, net }) => ({
    name: `${monthName(key)}${full ? "" : " (part)"}`,
    label: month(key, { month: "short" }),
    income,
    expense,
    net,
  }));

export const describeChange = (change) => {
  if (change === null) return "";
  if (Math.abs(change) < 5) return "Steady last month";
  return `${change > 0 ? "Up" : "Down"} ${Math.abs(change)}% last month`;
};
