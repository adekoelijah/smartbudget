import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import zlib from "node:zlib";
import ExcelJS from "exceljs";

import { createUser, startTestServer } from "./support/server.js";
import Budget from "../src/models/Budget.js";
import Notification from "../src/models/Notification.js";
import Transaction from "../src/models/Transaction.js";
import parseStatement from "../src/services/statement/parseStatement.js";
import readTables from "../src/services/statement/readTable.js";

let app;
before(async () => {
  app = await startTestServer();
});
after(() => app.stop());

const read = async (text) => parseStatement(await readTables(Buffer.from(text)), { now: new Date("2026-12-05T12:00:00Z") });

const upload = async (token, content, field = "statement") => {
  const body = new FormData();
  body.append(field, new Blob([content]), "statement.csv");
  const response = await fetch(`${app.url}/api/savings/statements/preview`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body,
  });
  return { status: response.status, data: await response.json() };
};

const importRows = (token, rows) => app.request("POST", "/api/savings/statements/import", { token, body: { rows } });

const STATEMENT = [
  "ACME BANK PLC",
  "Account Number: 0123456789",
  "",
  "Trans. Date,Value Date,Narration,Debit(₦),Credit(₦),Balance(₦)",
  "01/10/2026,01/10/2026,Opening Balance,,,\"10,000.00\"",
  "02/10/2026,02/10/2026,NIP SALARY OCTOBER ACME LTD,,\"450,000.00\",\"460,000.00\"",
  "03/10/2026,03/10/2026,TRF TO 0987654321 LANDLORD RENT,\"120,000.00\",,\"340,000.00\"",
  "04/10/2026,04/10/2026,POS CHICKEN REPUBLIC IKEJA,\"4,500.50\",,\"335,499.50\"",
  "04/10/2026,04/10/2026,POS CHICKEN REPUBLIC IKEJA,\"4,500.50\",,\"330,999.00\"",
  "31/02/2026,31/02/2026,BAD DATE,100.00,,",
  "13/10/2026,13/10/2026,PIGGYVEST SAVINGS,\"50,000.00\",,",
  ",,TOTAL,\"179,001.00\",\"450,000.00\",",
].join("\n");

test("reads a bank export with a letterhead and separate debit and credit columns", async () => {
  const { rows, skipped, skippedCount } = await read(STATEMENT);

  assert.deepEqual(
    rows.map(({ date, type, amount, category }) => [date, type, amount, category]),
    [
      ["2026-10-02", "income", 450000, "Salary"],
      ["2026-10-03", "expense", 120000, "Rent"],
      ["2026-10-04", "expense", 4500.5, "Food"],
      ["2026-10-04", "expense", 4500.5, "Food"],
      ["2026-10-13", "expense", 50000, "Savings"],
    ]
  );
  assert.match(rows[1].title, /••••4321/);
  assert.doesNotMatch(rows[1].title, /0987654321/);
  assert.equal(skippedCount, 1);
  assert.match(skipped[0].reason, /date/);
});

test("reads a signed amount column, a direction column and month-first dates", async () => {
  const signed = await read("Date;Description;Amount\n10/25/2026;Netflix;-4400\n10/26/2026;Refund from Jumia;1200\n");
  assert.deepEqual(signed.rows.map((r) => [r.date, r.type, r.category]), [
    ["2026-10-25", "expense", "Entertainment"],
    ["2026-10-26", "income", "Refund"],
  ]);

  const marked = await read("Date,Details,Amount,Dr/Cr\n05-Oct-26,Uber trip,2500,DR\n2026-10-06,Invoice 12,9000,CR\n");
  assert.deepEqual(marked.rows.map((r) => [r.date, r.type]), [["2026-10-05", "expense"], ["2026-10-06", "income"]]);
});

test("refuses statements it cannot read honestly", async () => {
  await assert.rejects(read("Date,Description,Amount\n01/10/2026,Mystery,500\n"), { code: "DIRECTION_UNKNOWN" });
  await assert.rejects(read("Name,Phone\nAda,080\n"), { code: "COLUMNS_NOT_FOUND" });
  await assert.rejects(read("Currency: USD\nDate,Description,Debit,Credit\n01/10/2026,Fee,5,\n"), { code: "FOREIGN_CURRENCY" });
  await assert.rejects(read("%PDF-1.7 ..."), { code: "UNSUPPORTED_FILE", statusCode: 415 });
  await assert.rejects(read("Date,Debit\n\u0000\u0001"), { code: "UNREADABLE_FILE" });
});

test("reads an Excel statement", async () => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Statement");
  sheet.addRow(["Statement of account"]);
  sheet.addRow([]);
  sheet.addRow(["Date", "Description", "Money In", "Money Out"]);
  sheet.addRow([new Date("2026-10-07T00:00:00Z"), "MTN airtime", null, 1000]);
  sheet.addRow(["08/10/2026", "Dividend", 2000.25, null]);

  const { rows } = parseStatement(await readTables(Buffer.from(await workbook.xlsx.writeBuffer())), {
    now: new Date("2026-12-05T12:00:00Z"),
  });
  assert.deepEqual(rows.map((r) => [r.date, r.type, r.amount, r.category]), [
    ["2026-10-07", "expense", 1000, "Bills"],
    ["2026-10-08", "income", 2000.25, "Investment"],
  ]);
});

// A one-entry zip whose content unpacks far beyond the limit.
const zipBomb = () => {
  const packed = zlib.deflateRawSync(Buffer.alloc(40 * 1024 * 1024));
  const name = Buffer.from("a.xml");
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(8, 8);
  local.writeUInt32LE(packed.length, 18);
  local.writeUInt16LE(name.length, 26);
  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50, 0);
  central.writeUInt16LE(8, 10);
  central.writeUInt32LE(packed.length, 20);
  central.writeUInt16LE(name.length, 28);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(1, 10);
  end.writeUInt32LE(local.length + name.length + packed.length, 16);
  return Buffer.concat([local, name, packed, central, name, end]);
};

test("limits what an upload can cost", async () => {
  const { token } = await createUser();

  const bomb = await upload(token, zipBomb());
  assert.equal(bomb.status, 413);
  assert.equal(bomb.data.code, "FILE_TOO_LARGE");

  const big = await upload(token, Buffer.alloc(2 * 1024 * 1024 + 1, "a"));
  assert.equal(big.status, 413);

  const wrongField = await upload(token, STATEMENT, "file");
  assert.equal(wrongField.status, 400);
  assert.equal(wrongField.data.code, "INVALID_UPLOAD");

  assert.equal((await upload(null, STATEMENT)).status, 401);
});

test("preview saves nothing; import records each chosen row once", async () => {
  const { user, token } = await createUser();
  await Budget.create({ user: user._id, name: "Food", category: "Food", limit: 50000 });

  const preview = await upload(token, STATEMENT);
  assert.equal(preview.status, 200);
  assert.equal(preview.data.meta.count, 5);
  assert.equal(preview.data.data.rows.some((row) => row.alreadyRecorded), false);
  assert.equal(preview.data.data.rows[0].importKey, undefined);
  assert.equal(await Transaction.countDocuments({ user: user._id }), 0);

  const rows = preview.data.data.rows;
  const first = await importRows(token, rows);
  assert.equal(first.status, 201);
  assert.deepEqual(first.data.data, { imported: 5, alreadyRecorded: 0 });

  const second = await importRows(token, rows);
  assert.equal(second.status, 200);
  assert.deepEqual(second.data.data, { imported: 0, alreadyRecorded: 5 });
  assert.equal(await Transaction.countDocuments({ user: user._id }), 5);
  assert.equal(await Notification.countDocuments({ user: user._id }), 1);

  const again = await upload(token, STATEMENT);
  assert.equal(again.data.data.rows.every((row) => row.alreadyRecorded), true);

  const listed = await app.request("GET", "/api/transactions", { token });
  assert.equal(listed.data[0].importKey, undefined);
});

test("a transaction typed in by hand is recognised in the statement", async () => {
  const { user, token } = await createUser();
  await Transaction.create({ user: user._id, title: "Lunch", amount: 4500.5, category: "Food", type: "expense", date: "2026-10-04" });

  const { data } = await upload(token, STATEMENT);
  const lunches = data.data.rows.filter((row) => row.amount === 4500.5);
  assert.deepEqual(lunches.map((row) => row.alreadyRecorded), [true, false]);
});

test("imports stay with the signed-in user and take no extra fields", async () => {
  const alice = await createUser();
  const bob = await createUser();
  const row = { date: "2026-10-02", title: "Pay", amount: 1000, type: "income", category: "Salary" };

  await importRows(alice.token, [row]);
  const mine = await importRows(bob.token, [{ ...row, user: String(alice.user._id), importKey: "forged" }]);

  assert.equal(mine.data.data.imported, 1);
  assert.equal(await Transaction.countDocuments({ user: alice.user._id }), 1);
  assert.equal(await Transaction.countDocuments({ user: bob.user._id }), 1);
});

test("one bad row rejects the whole import", async () => {
  const { user, token } = await createUser();
  const good = { date: "2026-10-02", title: "Pay", amount: 1000, type: "income", category: "Salary" };

  for (const bad of [{ amount: -5 }, { amount: "10" }, { date: "2099-01-01" }, { date: "yesterday" }, { type: "gift" }, { title: 7 }]) {
    const res = await importRows(token, [good, { ...good, ...bad }]);
    assert.equal(res.status, 400, JSON.stringify(bad));
    assert.equal(res.data.code, "INVALID_ROWS");
  }
  assert.equal((await importRows(token, [])).status, 400);
  assert.equal((await importRows(token, "rows")).status, 400);
  assert.equal(await Transaction.countDocuments({ user: user._id }), 0);
});

test("the same import sent twice at once is stored once", async () => {
  const { user, token } = await createUser();
  const rows = Array.from({ length: 40 }, (_, i) => ({ date: "2026-10-02", title: `Item ${i}`, amount: 100 + i, type: "expense", category: "Food" }));

  const results = await Promise.all([importRows(token, rows), importRows(token, rows)]);

  assert.deepEqual(results.map((r) => r.status < 300), [true, true]);
  assert.equal(results[0].data.data.imported + results[1].data.data.imported, 40);
  assert.equal(await Transaction.countDocuments({ user: user._id }), 40);
});
