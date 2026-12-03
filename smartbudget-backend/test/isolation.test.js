import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createUser, startTestServer } from "./support/server.js";
import Budget from "../src/models/Budget.js";
import Transaction from "../src/models/Transaction.js";

let app;
before(async () => {
  app = await startTestServer();
});
after(() => app.stop());

const seed = async (user, title, amount) => {
  await Transaction.create({ user: user._id, title, amount, category: "Food", type: "expense" });
  await Budget.create({ user: user._id, name: `${title} budget`, limit: 1000 });
};

test("CR-02: the dashboard only returns the caller's data", async () => {
  const alice = await createUser();
  const bob = await createUser();
  await seed(alice.user, "alice-lunch", 100);
  await seed(bob.user, "bob-secret", 999);

  const res = await app.request("GET", "/api/dashboard", { token: alice.token });

  assert.equal(res.status, 200);
  assert.deepEqual(res.data.transactions.map((t) => t.title), ["alice-lunch"]);
  assert.deepEqual(res.data.budgets.map((b) => b.name), ["alice-lunch budget"]);
  assert.equal(res.data.stats.expenses, 100);
});
