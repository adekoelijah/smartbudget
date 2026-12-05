import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createUser, startTestServer } from "./support/server.js";
import Transaction from "../src/models/Transaction.js";

let app;
before(async () => {
  app = await startTestServer();
});
after(() => app.stop());

const valid = { title: "Rice", amount: 250.75, category: "Food", type: "expense" };
const create = async (token, body = valid) =>
  app.request("POST", "/api/transactions", { token, body });

test("H-01: an update cannot move a transaction to another user", async () => {
  const alice = await createUser();
  const bob = await createUser();
  const { data } = await create(alice.token);

  const res = await app.request("PUT", `/api/transactions/${data._id}`, {
    token: alice.token,
    body: { user: String(bob.user._id), title: "Beans" },
  });

  assert.equal(res.status, 200);
  const stored = await Transaction.findById(data._id);
  assert.equal(String(stored.user), String(alice.user._id));
  assert.equal(stored.title, "Beans");
});

test("a user cannot update or delete another user's transaction", async () => {
  const alice = await createUser();
  const bob = await createUser();
  const { data } = await create(alice.token);
  const path = `/api/transactions/${data._id}`;

  assert.equal((await app.request("PUT", path, { token: bob.token, body: { amount: 1 } })).status, 404);
  assert.equal((await app.request("DELETE", path, { token: bob.token })).status, 404);
});

test("H-02: invalid amounts are rejected with 400", async () => {
  const { token } = await createUser();
  for (const amount of [0, -5, 10.555, 1e13, "abc"]) {
    const res = await create(token, { ...valid, amount });
    assert.equal(res.status, 400, `amount ${amount} -> ${res.status}`);
  }
  for (const amount of [0.01, 19.99, "1500", 999999999999.99]) {
    assert.equal((await create(token, { ...valid, amount })).status, 201, `amount ${amount}`);
  }
});

test("H-02: invalid budget limits are rejected with 400", async () => {
  const { token } = await createUser();
  const post = (limit) => app.request("POST", "/api/budgets", { token, body: { name: "Food", limit } });
  assert.equal((await post(-1)).status, 400);
  assert.equal((await post(10.001)).status, 400);
  assert.equal((await post(0)).status, 201);
});

test("invalid titles, categories and dates are refused with a readable 400", async () => {
  const { token } = await createUser();
  const cases = [
    [{ title: "   " }, "Enter a title."],
    [{ title: "x".repeat(121) }, "Keep the title under 120 characters."],
    [{ category: "x".repeat(61) }, "Keep the category under 60 characters."],
    [{ date: "soon" }, "Enter a valid date."],
    [{ date: "" }, "Choose a date."],
  ];

  for (const [change, message] of cases) {
    const res = await create(token, { ...valid, ...change });
    assert.equal(res.status, 400, JSON.stringify(change));
    assert.equal(res.data.code, "VALIDATION_ERROR");
    assert.equal(res.data.message, message);
  }
});

test("an update cannot clear the date, and a missing record has a code", async () => {
  const { token } = await createUser();
  const { data } = await create(token);
  const path = `/api/transactions/${data._id}`;

  assert.equal((await app.request("PUT", path, { token, body: { date: null } })).status, 400);
  assert.equal((await app.request("DELETE", path, { token })).status, 204);
  const gone = await app.request("DELETE", path, { token });
  assert.equal(gone.status, 404);
  assert.equal(gone.data.code, "TRANSACTION_NOT_FOUND");
});
