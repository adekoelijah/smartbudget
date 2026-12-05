import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createUser, startTestServer } from "./support/server.js";
import Transaction from "../src/models/Transaction.js";

let app;
before(async () => {
  app = await startTestServer();
});
after(() => app.stop());

const addTx = (token, amount, category = "Food", extra = {}) =>
  app.request("POST", "/api/transactions", {
    token,
    body: { title: "t", amount, category, type: "expense", ...extra },
  });
const addBudget = (token, body) => app.request("POST", "/api/budgets", { token, body });
const budgets = async (token) => (await app.request("GET", "/api/budgets", { token })).data;

test("H-10: spending counts this month's expenses matching the budget name", async () => {
  const { token } = await createUser();
  await addBudget(token, { name: "Food", limit: 1000 });
  await addTx(token, 0.1);
  await addTx(token, 0.2, "food");
  await addTx(token, 500, "Transport");
  await addTx(token, 900, "Food", { date: "2020-01-15" });
  await addTx(token, 50, "Food", { type: "income" });

  assert.equal((await budgets(token))[0].spent, 0.3);
  const dashboard = await app.request("GET", "/api/dashboard", { token });
  assert.equal(dashboard.data.budgets[0].spent, 0.3);
});

test("H-10: a stored category wins over the name; renaming works without one", async () => {
  const { token } = await createUser();
  await addTx(token, 40, "Transport");
  await addTx(token, 7, "Food");
  const withCategory = await addBudget(token, { name: "Commute", limit: 100, category: "Transport" });
  assert.equal(withCategory.data.spent, 40);

  const named = await addBudget(token, { name: "Misc", limit: 100 });
  const renamed = await app.request("PUT", `/api/budgets/${named.data._id}`, { token, body: { name: "Food" } });
  assert.equal(renamed.data.spent, 7);
});

test("blank or malformed budget input is refused with a readable message", async () => {
  const { token } = await createUser();
  for (const body of [
    { name: "Food", limit: "" },
    { name: "Food", limit: 10.005 },
    { name: "Food", limit: -1 },
    { name: "   ", limit: 10 },
    { name: { $gt: "" }, limit: 10 },
  ]) {
    const res = await addBudget(token, body);
    assert.equal(res.status, 400, JSON.stringify(body));
    assert.equal(res.data.code, "INVALID_BUDGET");
  }
  assert.deepEqual(await budgets(token), []);
});

test("one budget per category, per user", async () => {
  const { token } = await createUser();
  const other = await createUser();
  await addBudget(token, { name: "Food", limit: 100 });

  const clash = await addBudget(token, { name: "Eating", limit: 50, category: "FOOD" });
  assert.equal(clash.status, 409);
  assert.equal(clash.data.code, "DUPLICATE_BUDGET");
  assert.equal((await addBudget(other.token, { name: "Food", limit: 100 })).status, 201);

  const transport = await addBudget(token, { name: "Transport", limit: 100 });
  const path = `/api/budgets/${transport.data._id}`;
  assert.equal((await app.request("PUT", path, { token, body: { category: "food" } })).status, 409);
  assert.equal((await app.request("PUT", path, { token, body: { limit: 200 } })).status, 200);
});

test("H-12: deleting a budget keeps the transactions", async () => {
  const { user, token } = await createUser();
  const { data } = await addBudget(token, { name: "Food", limit: 1000, category: "Food" });
  await addTx(token, 25);

  assert.equal((await app.request("DELETE", `/api/budgets/${data._id}`, { token })).status, 200);
  assert.equal(await Transaction.countDocuments({ user: user._id }), 1);
});

test("M-09: recalculate and sync work", async () => {
  const { token } = await createUser();
  await addBudget(token, { name: "Food", limit: 10 });
  for (const path of ["/api/budgets/sync", "/api/budgets/recalculate"]) {
    assert.equal((await app.request("POST", path, { token })).status, 200, path);
  }
});

test("M-11: analytics keeps the same month of different years apart", async () => {
  const { user } = await createUser();
  for (const date of ["2025-01-10", "2026-01-10"]) {
    await Transaction.create({ user: user._id, title: "pay", amount: 100, category: "Salary", type: "income", date });
  }
  const { buildAnalytics } = await import("../src/services/analyticsService.js");
  const analytics = await buildAnalytics(user._id);
  assert.deepEqual(analytics.monthly.map((m) => m.month), ["Jan 2025", "Jan 2026"]);
  assert.equal(analytics.summary.totalIncome, 200);
});
