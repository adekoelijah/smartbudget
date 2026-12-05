// Finds the transaction table inside a bank's export and reads it. Banks put a
// letterhead above the table and name its columns differently.
import categorise from "./categorise.js";
import statementError from "./statementError.js";
import { cleanTitle, isMonthFirst, parseDay, parseMoney } from "./statementValues.js";
import { MAX_AMOUNT, fromMinor } from "../../utils/money.js";

export const MAX_TRANSACTIONS = 3000;
const HEADER_SEARCH_ROWS = 40;
const MAX_EXAMPLES = 8;

// In order of preference.
const COLUMNS = {
  date: ["transaction date", "trans date", "txn date", "tran date", "date", "date time", "posting date", "posted date", "entry date", "value date"],
  title: ["description", "narration", "transaction details", "transaction description", "details", "particulars", "remarks", "narrative", "memo", "to from"],
  debit: ["debit", "debits", "debit amount", "withdrawal", "withdrawals", "money out", "paid out", "dr"],
  credit: ["credit", "credits", "credit amount", "deposit", "deposits", "money in", "paid in", "lodgement", "lodgements", "cr"],
  amount: ["amount", "transaction amount"],
  direction: ["dr cr", "cr dr", "type", "transaction type", "indicator"],
  currency: ["currency", "ccy"],
};

const headerText = (value) =>
  String(value ?? "")
    .toLowerCase()
    .replace(/\(.*?\)|ngn|₦/g, " ")
    .replace(/[^a-z]+/g, " ")
    .trim();

const columnsOf = (row) => {
  const names = row.map(headerText);
  const found = {};
  for (const [key, aliases] of Object.entries(COLUMNS)) {
    const alias = aliases.find((name) => names.includes(name));
    if (alias) found[key] = names.indexOf(alias);
  }
  const money = ["debit", "credit", "amount"].some((key) => key in found);
  return "date" in found && money ? found : null;
};

const findTable = (tables) => {
  for (const rows of tables) {
    for (let index = 0; index < Math.min(rows.length, HEADER_SEARCH_ROWS); index += 1) {
      const columns = columnsOf(rows[index]);
      if (columns) return { preamble: rows.slice(0, index), body: rows.slice(index + 1), columns, offset: index + 2 };
    }
  }
  throw statementError(
    "COLUMNS_NOT_FOUND",
    "We could not find the transaction table. It needs a Date column, and either Debit and Credit columns or an Amount column."
  );
};

// The app records naira, and amounts in another currency cannot be added to it.
const assertNaira = ({ preamble, body, columns }) => {
  const heading = preamble.map((row) => row.join(" ")).join(" ");
  const labelled = /currency\W*(usd|gbp|eur|cad|us dollar|pound|euro)/i.test(heading);
  const column = "currency" in columns && body.some((row) => /^(usd|gbp|eur|cad)$/i.test(String(row[columns.currency] ?? "").trim()));
  if (labelled || column) throw statementError("FOREIGN_CURRENCY", "This looks like a foreign currency account. Only naira statements can be analysed.");
};

const directionWord = (value) => {
  const match = /^(dr|debit|d|cr|credit|c)\.?$/i.exec(String(value ?? "").trim());
  return match ? (match[1][0].toLowerCase() === "d" ? "dr" : "cr") : null;
};

// { type, minor } for a row, { reason } when it cannot be used, or null when it
// holds no money at all.
const movementOf = (row, columns, signed) => {
  if ("debit" in columns || "credit" in columns) {
    const sides = [["expense", parseMoney(row[columns.debit])], ["income", parseMoney(row[columns.credit])]];
    if (sides.some(([, money]) => money && Number.isNaN(money.minor))) return { reason: "The amount is not a number." };
    const used = sides.filter(([, money]) => money?.minor > 0);
    if (used.length > 1) return { reason: "It shows money both in and out." };
    return used.length ? { type: used[0][0], minor: used[0][1].minor } : null;
  }

  const money = parseMoney(row[columns.amount]);
  if (!money || money.minor === 0) return null;
  if (Number.isNaN(money.minor)) return { reason: "The amount is not a number." };

  const word = directionWord(row[columns.direction]) ?? money.direction;
  if (word) return { type: word === "dr" ? "expense" : "income", minor: money.minor };
  if (money.negative) return { type: "expense", minor: money.minor };
  return signed ? { type: "income", minor: money.minor } : { reason: "We cannot tell whether this is money in or out." };
};

// A single Amount column is only usable when something in the file shows direction.
const hasSigns = (body, columns) =>
  body.some((row) => {
    const money = parseMoney(row[columns.amount]);
    return money?.negative || money?.direction || directionWord(row[columns.direction]);
  });

const parseStatement = (tables, { now = new Date() } = {}) => {
  const table = findTable(tables);
  const { body, columns, offset } = table;
  assertNaira(table);

  const split = "debit" in columns || "credit" in columns;
  const signed = !split && hasSigns(body, columns);
  if (!split && !signed) {
    throw statementError("DIRECTION_UNKNOWN", "We cannot tell money in from money out. Export a statement with Debit and Credit columns.");
  }

  const monthFirst = isMonthFirst(body.map((row) => row[columns.date] ?? ""));
  const latest = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const rows = [];
  const skipped = [];
  let skippedCount = 0;

  body.forEach((row, index) => {
    const movement = movementOf(row, columns, signed);
    const date = parseDay(row[columns.date], { monthFirst });
    // Blank lines, page footers and repeated headings carry neither.
    if (!movement) return;

    let reason = movement.reason;
    if (!reason && !date) reason = "The date is missing or unreadable.";
    else if (!reason && date > latest) reason = "The date is in the future.";
    else if (!reason && movement.minor > MAX_AMOUNT * 100) reason = "The amount is too large.";

    if (reason) {
      // A totals line has amounts but no date, and is not a lost transaction.
      if (!date && !String(row[columns.date] ?? "").trim()) return;
      skippedCount += 1;
      if (skipped.length < MAX_EXAMPLES) skipped.push({ line: offset + index, reason });
      return;
    }

    const title = cleanTitle(row[columns.title]);
    rows.push({ date, title, amount: fromMinor(movement.minor), type: movement.type, category: categorise(title, movement.type) });
  });

  if (rows.length === 0) throw statementError("NO_TRANSACTIONS", "We found the table but no transactions we could read.");
  if (rows.length > MAX_TRANSACTIONS) {
    throw statementError("TOO_MANY_ROWS", `A statement can hold up to ${MAX_TRANSACTIONS.toLocaleString("en-NG")} transactions. Export a shorter period.`);
  }

  rows.sort((a, b) => a.date.localeCompare(b.date));
  return { rows, skipped, skippedCount };
};

export default parseStatement;
