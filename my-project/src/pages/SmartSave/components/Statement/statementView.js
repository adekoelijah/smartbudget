// Page rules for the uploaded statement: which file is accepted, which rows are
// analysed, and which are still to be imported.

export const MAX_FILE_BYTES = 4 * 1024 * 1024;

// The server checks the content; this saves an upload that cannot succeed.
export const checkFile = (file) => {
  if (!file) return "Choose a statement file.";
  if (!/\.(pdf|csv|xlsx|txt)$/i.test(file.name)) return "Choose a PDF, Excel (.xlsx) or CSV file.";
  if (file.size > MAX_FILE_BYTES) return "Choose a file smaller than 4 MB. Export a shorter period if yours is larger.";
  if (!file.size) return "This file is empty.";
  return "";
};

export const isPdf = (name) => /\.pdf$/i.test(name);

// What to ask for when a protected PDF is refused, or null for any other failure.
export const passwordPrompt = (file, reply) => {
  if (reply?.code === "PASSWORD_REQUIRED") return { file, error: "" };
  return reply?.code === "PASSWORD_INCORRECT" ? { file, error: reply.message } : null;
};

// How far the rows can be trusted, for the notice above them. null for no notice.
export const describeReading = ({ name, balanceCheck }) => {
  if (balanceCheck?.mismatched) {
    const count = balanceCheck.mismatched;
    return { tone: "warning", text: `${count === 1 ? "1 row does" : `${count} rows do`} not add up with the balance on your statement. Compare ${count === 1 ? "it" : "them"} before importing.` };
  }
  if (balanceCheck) return { tone: "good", text: "The amounts agree with the running balance on your statement." };
  return isPdf(name) ? { tone: "warning", text: "This PDF has no balance to check against. Compare a few rows with your statement." } : null;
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
  // Offered only when there is something to check.
  { id: "check", label: "Check the balance", test: ({ balanceMismatch }) => Boolean(balanceMismatch), optional: true },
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
