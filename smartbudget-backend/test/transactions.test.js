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
