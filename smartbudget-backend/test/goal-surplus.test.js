import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createUser, startTestServer } from "./support/server.js";
import Transaction from "../src/models/Transaction.js";
import { confidenceFor, summariseMonths } from "../src/services/goalSurplusService.js";

let server;
before(async () => {
  server = await startTestServer();
});
after(async () => server?.stop());

const row = (type, amount, date, category = "Other") => ({ type, amount, category, date: new Date(`${date}T12:00:00Z`) });

test("surplus averages complete months and skips months with no data", () => {
  const rows = [
    row("income", 500000, "2026-11-05", "Salary"),
    row("expense", 300000, "2026-11-10", "Rent"),
    row("income", 400000, "2026-09-05", "Salary"),
    row("expense", 100000, "2026-09-12", "Food"),
    row("income", 999999, "2026-12-01", "Salary"), // the current month is not complete
  ];
  const result = summariseMonths(rows, ["2026-11", "2026-10", "2026-09"], "Africa/Lagos");

  assert.equal(result.monthsUsed, 2);
  assert.equal(result.averageSurplus, 250000);
  assert.equal(result.confidence, "low");
  assert.deepEqual(result.topCategories[0], { category: "Rent", monthlyAverage: 150000 });
});

test("savings moves and refunds do not count as spending or earnings", () => {
  const rows = [
    row("income", 100000, "2026-11-01", "Salary"),
    row("expense", 40000, "2026-11-02", "Savings"),
    row("income", 5000, "2026-11-03", "Refund"),
    row("income", 8000, "2026-11-04", "Savings"),
  ];
  assert.equal(summariseMonths(rows, ["2026-11"], "Africa/Lagos").averageSurplus, 100000);
});

test("no data gives no figure rather than zero", () => {
  const result = summariseMonths([], ["2026-11"], "Africa/Lagos");
  assert.equal(result.averageSurplus, null);
  assert.equal(result.confidence, "low");
});

test("confidence follows the number of months", () => {
  assert.deepEqual([6, 5, 3, 2, 0].map(confidenceFor), ["high", "medium", "medium", "low", "low"]);
});

test("the endpoint needs a sign-in and only reads the caller's transactions", async () => {
  assert.equal((await server.request("GET", "/api/savings/goals/surplus")).status, 401);

  const a = await createUser();
  const b = await createUser();
  const now = new Date();
  const lastMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 15, 12));
  await Transaction.create({ user: a.user._id, title: "pay", amount: 200000, category: "Salary", type: "income", date: lastMonth });

  const mine = (await server.request("GET", "/api/savings/goals/surplus", { token: a.token })).data.data;
  const theirs = (await server.request("GET", "/api/savings/goals/surplus", { token: b.token })).data.data;

  assert.equal(mine.monthsUsed, 1);
  assert.equal(mine.averageSurplus, 200000);
  assert.equal(theirs.averageSurplus, null);
});
