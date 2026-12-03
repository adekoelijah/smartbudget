import { after, before, test } from "node:test";
import assert from "node:assert/strict";

// A fake provider key plus a stubbed fetch: nothing leaves the machine.
import "./support/env.js";
process.env.RESEND_API_KEY = "re_test_key";
process.env.EMAIL_FROM = "SmartBudget <no-reply@example.com>";
process.env.FRONTEND_URL = "http://app.example.com";

const realFetch = globalThis.fetch;
const sent = [];
globalThis.fetch = async (input, init) => {
  const url = String(input?.url || input);
  if (!url.includes("api.resend.com")) return realFetch(input, init);
  sent.push(JSON.parse(init.body));
  return new Response(JSON.stringify({ id: "1" }), { status: 200, headers: { "Content-Type": "application/json" } });
};

const { PASSWORD, createUser, startTestServer } = await import("./support/server.js");
const { default: User } = await import("../src/models/User.js");

let server;
before(async () => {
  server = await startTestServer();
  process.env.API_URL = server.url + "/api";
});
after(async () => {
  globalThis.fetch = realFetch;
  await server?.stop();
});

const update = (token, body) => server.request("PUT", "/api/users/profile", { token, body });

test("H-17: changing email needs the password and confirmation", async () => {
  const { user, token } = await createUser();
  const next = `new-${user._id}@example.com`;

  assert.equal((await update(token, { email: next })).status, 400);
  assert.equal((await update(token, { email: next, currentPassword: "wrong" })).status, 400);
  // Re-submitting the current address needs no password.
  assert.equal((await update(token, { email: user.email, firstName: "Ada" })).status, 200);
  assert.equal(sent.length, 0);

  const accepted = await update(token, { email: next, currentPassword: PASSWORD });
  assert.equal(accepted.status, 200);
  assert.equal(accepted.data.user.email, user.email);
  assert.equal(accepted.data.user.pendingEmail, next);
  assert.deepEqual([sent[0].to].flat(), [next]);

  const link = sent[0].html.match(/verify-email\/([a-f0-9]+)/i)[1];
  assert.equal((await server.request("GET", `/api/auth/verify-email/${link}`)).status < 400, true);

  const saved = await User.findById(user._id);
  assert.equal(saved.email, next);
  assert.equal(saved.pendingEmail, undefined);
});

test("H-17: Google accounts cannot change email", async () => {
  const { token } = await createUser({ authProvider: "google", password: undefined });
  assert.equal((await update(token, { email: "x@example.com" })).status, 400);
});
