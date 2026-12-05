// Preview reads a statement without saving anything. Import records the rows the
// user chose, once each.
import crypto from "node:crypto";

import parseStatement, { MAX_TRANSACTIONS } from "./parseStatement.js";
import readTables from "./readTable.js";
import statementError from "./statementError.js";
import { cleanTitle, parseDay } from "./statementValues.js";
import Transaction from "../../models/Transaction.js";
import { getUserTimezone } from "../budgetSpendingService.js";
import { createTransactionNotification } from "../notificationService.js";
import afterTransactionWrite from "../transactionEffects.js";
import { toMinor } from "../../utils/money.js";

const DAY_MS = 24 * 60 * 60 * 1000;

const sameMoney = ({ day, type, amount }) => `${day}|${type}|${toMinor(amount)}`;

// Two identical purchases on one day are both real, so each gets its own key,
// and importing the same statement again produces the same keys.
const withImportKeys = (rows) => {
  const seen = new Map();
  return rows.map((row) => {
    const base = `${row.date}|${row.type}|${toMinor(row.amount)}|${row.title.toLowerCase()}`;
    const occurrence = seen.get(base) ?? 0;
    seen.set(base, occurrence + 1);
    return { ...row, importKey: crypto.createHash("sha256").update(`${base}|${occurrence}`).digest("hex") };
  });
};

// The calendar day a saved transaction belongs to, for this user.
const dayOf = (value, timezone) =>
  value.getTime() % DAY_MS === 0 ? value.toISOString().slice(0, 10) : new Intl.DateTimeFormat("en-CA", { timeZone: timezone }).format(value);

// Marks rows the user has already recorded, whether imported or typed in.
const markRecorded = async (userId, rows) => {
  const [timezone, existing] = await Promise.all([
    getUserTimezone(userId),
    Transaction.find({
      user: userId,
      date: {
        $gte: new Date(Date.parse(rows[0].date) - 2 * DAY_MS),
        $lt: new Date(Date.parse(rows.at(-1).date) + 3 * DAY_MS),
      },
    })
      .select("+importKey amount type date")
      .lean(),
  ]);

  const keys = new Set(existing.map((item) => item.importKey).filter(Boolean));
  const unmatched = new Map();
  for (const item of existing) {
    const key = sameMoney({ day: dayOf(item.date, timezone), type: item.type, amount: item.amount });
    unmatched.set(key, (unmatched.get(key) ?? 0) + 1);
  }

  // Each saved record accounts for one statement row only.
  const take = (row) => {
    const key = sameMoney({ day: row.date, type: row.type, amount: row.amount });
    const left = unmatched.get(key) ?? 0;
    unmatched.set(key, left - 1);
    return left > 0;
  };

  const imported = rows.map((row) => keys.has(row.importKey) && (take(row), true));
  return rows.map(({ importKey: _, ...row }, index) => ({ ...row, alreadyRecorded: imported[index] || take(rows[index]) }));
};

export const previewStatement = async (userId, buffer, { password } = {}) => {
  const { rows, ...found } = parseStatement(await readTables(buffer, { password }));
  return { ...found, rows: await markRecorded(userId, withImportKeys(rows)) };
};

const readRow = (row, index, latest) => {
  const fail = (what) => {
    throw statementError("INVALID_ROWS", `Row ${index + 1}: ${what}`);
  };

  if (!row || typeof row !== "object") fail("is not a transaction.");
  const date = typeof row.date === "string" && row.date.length === 10 ? parseDay(row.date) : null;
  if (!date || date > latest) fail("has an invalid date.");
  if (typeof row.amount !== "number") fail("has an invalid amount.");
  if (typeof row.title !== "string" || typeof row.category !== "string") fail("needs a title and a category.");

  return { date, title: cleanTitle(row.title), amount: row.amount, type: row.type, category: row.category };
};

const insertNew = async (documents) => {
  try {
    return (await Transaction.insertMany(documents, { ordered: false })).length;
  } catch (error) {
    // The same import sent twice at once: the unique index keeps one copy.
    const duplicates = error.writeErrors?.every((item) => item.err?.code === 11000 || item.code === 11000);
    if (!duplicates) throw error;
    return error.insertedDocs?.length ?? 0;
  }
};

export const importStatement = async (user, input) => {
  if (!Array.isArray(input) || input.length === 0) throw statementError("INVALID_ROWS", "Choose at least one transaction to import.");
  if (input.length > MAX_TRANSACTIONS) throw statementError("TOO_MANY_ROWS", `Import up to ${MAX_TRANSACTIONS} transactions at a time.`);

  const latest = new Date(Date.now() + DAY_MS).toISOString().slice(0, 10);
  const rows = withImportKeys(input.map((row, index) => readRow(row, index, latest)));

  const known = new Set(
    (await Transaction.find({ user: user._id, importKey: { $in: rows.map((row) => row.importKey) } }).select("+importKey").lean()).map(
      (item) => item.importKey
    )
  );

  // Fields are listed one by one, so a row cannot set an owner or anything else.
  const documents = rows
    .filter((row) => !known.has(row.importKey))
    .map(({ date, title, amount, type, category, importKey }) => {
      const document = new Transaction({ user: user._id, title, amount, type, category, date, importKey });
      const problem = document.validateSync();
      // The narration is left out: error messages are written to the server log.
      if (problem) throw statementError("INVALID_ROWS", `One transaction cannot be saved. ${Object.values(problem.errors)[0].message}`);
      return document;
    });

  const imported = documents.length ? await insertNew(documents) : 0;

  if (imported > 0) {
    // One notice for the whole statement, not one for each row.
    if (user.notificationSettings?.financial?.transactionAlerts !== false) {
      try {
        await createTransactionNotification({
          userId: user._id,
          title: "Statement imported",
          message: `${imported} ${imported === 1 ? "transaction was" : "transactions were"} added from your bank statement.`,
          metadata: { imported },
        });
      } catch (error) {
        console.error("STATEMENT_NOTIFICATION_ERROR:", error);
      }
    }
    await afterTransactionWrite(user._id, { imported }, "transaction:imported");
  }

  return { imported, alreadyRecorded: rows.length - imported };
};
