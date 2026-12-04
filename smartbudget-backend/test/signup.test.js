import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { PASSWORD, startTestServer } from "./support/server.js";

let app;
before(async () => {
  app = await startTestServer();
});
after(() => app.stop());

const signup = (overrides) =>
  app.request("POST", "/api/auth/signup", {
    body: { firstName: "Ada", lastName: "Obi", email: "a@example.com", password: PASSWORD, ...overrides },
  });

test("M-05: real names with hyphens, apostrophes and accents are accepted", async () => {
  const res = await signup({ firstName: "Mary-Jane", lastName: "O'Brien Adéọlá", email: "mj@example.com" });
  assert.equal(res.status, 201, JSON.stringify(res.data));
});

test("H-06: invalid signup returns 400 without internal details", async () => {
  const res = await signup({ firstName: "<script>", email: "b@example.com" });
  assert.equal(res.status, 400);
  assert.equal(res.data.error, undefined);
  assert.equal(res.data.stack, undefined);
});
