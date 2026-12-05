import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import PDFDocument from "pdfkit";

import { createUser, startTestServer } from "./support/server.js";
import Transaction from "../src/models/Transaction.js";
import parseStatement from "../src/services/statement/parseStatement.js";
import readTables from "../src/services/statement/readTable.js";

let app;
before(async () => {
  app = await startTestServer();
});
after(() => app.stop());

// `pages` are lists of [text, x, y]. A negative x is a right edge.
const makePdf = (pages, options = {}) =>
  new Promise((resolve) => {
    const doc = new PDFDocument({ margin: 0, autoFirstPage: false, ...options });
    const chunks = [];
    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    for (const words of pages) {
      doc.addPage({ size: "A4", margin: 0 }).fontSize(8);
      for (const [text, x, y] of words) doc.text(text, x < 0 ? -x - doc.widthOfString(text) : x, y, { lineBreak: false });
    }
    doc.end();
  });

const read = async (buffer, options) => parseStatement(await readTables(buffer, options), { now: new Date("2026-12-05T12:00:00Z") });
const summary = ({ rows }) => rows.map((r) => [r.date, r.type, r.amount, r.title]);

const heading = (y) => [["Date", 40, y], ["Description", 110, y], ["Debit", -380, y], ["Credit", -460, y], ["Balance", -550, y]];
const line = (y, date, text, debit, credit, balance) =>
  [[date, 40, y], [text, 110, y], [debit, -380, y], [credit, -460, y], [balance, -550, y]].filter(([value]) => value);

const SIMPLE = [
  [
    ["ACME BANK PLC", 40, 40],
    ["Account Number: 0123456789", 40, 54],
    ...heading(90),
    ["Opening Balance", 110, 106],
    ["10,000.00", -550, 106],
    ...line(120, "02/10/2026", "NIP SALARY ACME LTD", "", "450,000.00", "460,000.00"),
    ...line(134, "03/10/2026", "TRANSFER TO 0987654321", "120,000.00", "", "340,000.00"),
    ["FOR LANDLORD RENT", 110, 144],
    ...line(160, "04/10/2026", "POS CHICKEN REPUBLIC", "4,500.50", "", "335,499.50"),
    ["Page 1 of 2", 280, 800],
  ],
  [
    ...heading(60),
    ...line(76, "05/10/2026", "MTN AIRTIME", "1,000.00", "", "334,499.50"),
    ...line(90, "06/10/2026", "UBER TRIP", "2,500.00", "", "331,999.50"),
    ["This is a computer generated statement.", 110, 130],
  ],
];

test("rebuilds the table of a PDF, across pages and wrapped narrations", async () => {
  const result = await read(await makePdf(SIMPLE));

  assert.deepEqual(summary(result), [
    ["2026-10-02", "income", 450000, "NIP SALARY ACME LTD"],
    ["2026-10-03", "expense", 120000, "TRANSFER TO ••••4321 FOR LANDLORD RENT"],
    ["2026-10-04", "expense", 4500.5, "POS CHICKEN REPUBLIC"],
    ["2026-10-05", "expense", 1000, "MTN AIRTIME"],
    ["2026-10-06", "expense", 2500, "UBER TRIP"],
  ]);
  assert.equal(result.skippedCount, 0);
  assert.deepEqual(result.balanceCheck, { checked: 4, mismatched: 0 });
});

test("reads a layout with value dates, references, remarks on the right and newest first", async () => {
  const head = [["Trans. Date", 30, 80], ["Value Date", 90, 80], ["Reference", 150, 80], ["Debits", -265, 80], ["Credits", -335, 80], ["Balance", -410, 80], ["Remarks", 430, 80]];
  const row = (y, date, ref, debit, credit, balance, remarks) =>
    [[date, 30, y], [date, 90, y], [ref, 150, y], [debit, -265, y], [credit, -335, y], [balance, -410, y], [remarks, 430, y]].filter(([value]) => value);
  const result = await read(
    await makePdf([[...head, ...row(96, "07-Oct-2026", "REF778", "", "5,000.00", "14,000.00", "Dividend"), ...row(110, "06-Oct-2026", "REF777", "1,000.00", "", "9,000.00", "Netflix")]])
  );

  assert.deepEqual(summary(result), [
    ["2026-10-06", "expense", 1000, "Netflix"],
    ["2026-10-07", "income", 5000, "Dividend"],
  ]);
  assert.deepEqual(result.balanceCheck, { checked: 1, mismatched: 0 });
});

test("reads two-line headings and an amount column marked DR or CR", async () => {
  const result = await read(
    await makePdf([
      [
        ["Transaction", 40, 80], ["Transaction", -400, 80],
        ["Date", 40, 90], ["Details", 120, 90], ["Amount", -400, 90],
        ["01 Oct 2026", 40, 106], ["Shoprite", 120, 106], ["7,200.00 DR", -400, 106],
        ["02 Oct 2026", 40, 120], ["Salary", 120, 120], ["90,000.00 CR", -400, 120],
      ],
    ])
  );

  assert.deepEqual(summary(result).map(([date, type, amount]) => [date, type, amount]), [
    ["2026-10-01", "expense", 7200],
    ["2026-10-02", "income", 90000],
  ]);
});

test("flags a row that does not add up with the balance", async () => {
  const result = await read(
    await makePdf([
      [
        ...heading(80),
        ...line(96, "01/10/2026", "A", "", "100.00", "100.00"),
        ...line(110, "02/10/2026", "B", "30.00", "", "70.00"),
        ...line(124, "03/10/2026", "C", "10.00", "", "5.00"),
      ],
    ])
  );

  assert.deepEqual(result.balanceCheck, { checked: 2, mismatched: 1 });
  assert.deepEqual(result.rows.map((row) => Boolean(row.balanceMismatch)), [false, false, true]);
});

test("refuses PDFs it cannot read", async () => {
  await assert.rejects(read(await makePdf([[]])), { code: "SCANNED_PDF" });
  await assert.rejects(read(await makePdf([[["Thank you for banking with us", 40, 40]]])), { code: "COLUMNS_NOT_FOUND" });
  await assert.rejects(read(Buffer.from("%PDF-1.7 broken")), { code: "UNREADABLE_FILE" });
  await assert.rejects(read(await makePdf(Array.from({ length: 151 }, () => [["x", 40, 40]]))), { code: "FILE_TOO_LARGE" });
});

const upload = async (token, content, password) => {
  const body = new FormData();
  body.append("statement", new Blob([content]), "statement.pdf");
  if (password !== undefined) body.append("password", password);
  const response = await fetch(`${app.url}/api/savings/statements/preview`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body });
  return { status: response.status, data: await response.json() };
};

test("opens a protected PDF with its password, saving nothing", async () => {
  const { user, token } = await createUser();
  const locked = await makePdf(SIMPLE, { userPassword: "4321", pdfVersion: "1.7" });

  const asked = await upload(token, locked);
  assert.deepEqual([asked.status, asked.data.code], [422, "PASSWORD_REQUIRED"]);

  const wrong = await upload(token, locked, "0000");
  assert.deepEqual([wrong.status, wrong.data.code], [422, "PASSWORD_INCORRECT"]);
  assert.doesNotMatch(JSON.stringify(wrong.data), /0000/);

  const opened = await upload(token, locked, "4321");
  assert.equal(opened.status, 200);
  assert.equal(opened.data.meta.count, 5);
  assert.deepEqual(opened.data.meta.balanceCheck, { checked: 4, mismatched: 0 });
  assert.equal(await Transaction.countDocuments({ user: user._id }), 0);

  const imported = await app.request("POST", "/api/savings/statements/import", { token, body: { rows: opened.data.data.rows } });
  assert.equal(imported.data.data.imported, 5);
});
