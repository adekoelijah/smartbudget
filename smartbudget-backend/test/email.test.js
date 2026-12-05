import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";

// A fake provider key plus a stubbed fetch: nothing leaves the machine.
import "./support/env.js";
process.env.RESEND_API_KEY = "re_test_key";
process.env.EMAIL_FROM = "SmartBudget <no-reply@example.com>";

const realFetch = globalThis.fetch;
const sent = [];
let providerFails = false;
globalThis.fetch = async (input, init) => {
  const url = String(input?.url || input);
  if (!url.includes("api.resend.com")) return realFetch(input, init);
  sent.push(JSON.parse(init.body));
  return new Response(
    JSON.stringify(providerFails ? { name: "validation_error", message: "bad sender" } : { id: "1" }),
    { status: providerFails ? 422 : 200, headers: { "Content-Type": "application/json" } },
  );
};

const { PASSWORD, createUser, startTestServer } = await import("./support/server.js");
const { default: User } = await import("../src/models/User.js");

let app;
before(async () => {
  app = await startTestServer();
});
after(() => app.stop());

const signup = (email) =>
  app.request("POST", "/api/auth/signup", {
    body: { firstName: "Ada", lastName: "Obi", email, password: PASSWORD },
  });

test("CR-05: verification email is sent from the configured address", async () => {
  providerFails = false;
  assert.equal((await signup("one@example.com")).status, 201);
  assert.equal(sent.at(-1).from, process.env.EMAIL_FROM);
});

test("CR-05: a provider rejection is reported, and the account still exists", async () => {
  providerFails = true;
  const res = await signup("two@example.com");
  assert.equal(res.status, 201);
  assert.match(res.data.message, /could not be sent/);
  assert.ok(await User.findOne({ email: "two@example.com" }));

  const reset = await app.request("POST", "/api/auth/forgot-password", { body: { email: "two@example.com" } });
  assert.equal(reset.status, 500);
});

test("M-04: a fresh verification link works straight after a resend", async () => {
  providerFails = false;
  const { user } = await createUser({ isEmailVerified: false });
  const token = crypto.randomBytes(32).toString("hex");
  user.emailVerificationToken = crypto.createHash("sha256").update(token).digest("hex");
  user.emailVerificationExpiry = new Date(Date.now() + 60_000);
  user.lastVerificationEmailSent = new Date();
  await user.save();

  const count = sent.length;
  const again = await app.request("POST", "/api/auth/resend-verification", { body: { email: user.email } });
  // Inside the cooldown the reply looks normal but nothing is sent.
  assert.equal(again.status, 200);
  assert.equal(sent.length, count);

  const res = await app.request("GET", `/api/auth/verify-email/${token}`);
  assert.equal(res.status, 200, JSON.stringify(res.data));
});
