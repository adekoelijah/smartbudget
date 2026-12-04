import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createUser, startTestServer } from "./support/server.js";

let app;
before(async () => {
  app = await startTestServer();
});
after(() => app.stop());

test("protected routes require a token", async () => {
  assert.equal((await app.request("GET", "/api/transactions")).status, 401);
});

test("a signed-in user can create and list a transaction", async () => {
  const { token } = await createUser();
  const created = await app.request("POST", "/api/transactions", {
    token,
    body: { title: "Rice", amount: 1500.5, category: "Food", type: "expense" },
  });
  assert.equal(created.status, 201);
  const list = await app.request("GET", "/api/transactions", { token });
  assert.equal(list.data.length, 1);
  assert.equal(list.data[0].amount, 1500.5);
});
