import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createUser, PASSWORD, startTestServer } from "./support/server.js";
import Notification from "../src/models/Notification.js";
import User from "../src/models/User.js";

let server;
before(async () => {
  server = await startTestServer();
});
after(async () => server?.stop());

const signup = (overrides) =>
  server.request("POST", "/api/auth/signup", { body: { firstName: "Ada", lastName: "Obi", email: "new@example.com", password: PASSWORD, ...overrides } });
const resend = (email) => server.request("POST", "/api/auth/resend-verification", { body: { email } });

test("malformed signup input is a 400, not a server error", async () => {
  for (const overrides of [{ firstName: { a: 1 } }, { email: ["a@example.com"] }, { password: 12345678 }, { password: "Aa1!" + "x".repeat(130) }]) {
    const reply = await signup(overrides);
    assert.equal(reply.status, 400, JSON.stringify(overrides).slice(0, 60));
    assert.equal(reply.data.code, "VALIDATION_ERROR");
  }
});

test("a registered address answers like a new one, and its owner is told once", async () => {
  const { user } = await createUser();
  const fresh = await signup({ email: "fresh@example.com" });

  for (const reply of [await signup({ email: user.email, password: "Other1!pass" }), await signup({ email: user.email.toUpperCase() })]) {
    assert.equal(reply.status, fresh.status);
    assert.deepEqual(reply.data, fresh.data);
  }
  assert.equal(await Notification.countDocuments({ user: user._id, type: "security" }), 1);
  assert.equal(await User.countDocuments({ email: user.email }), 1);
  assert.equal((await server.request("POST", "/api/auth/login", { body: { email: user.email, password: PASSWORD } })).status, 200);
  // Bad details are refused whether or not the address is taken.
  assert.equal((await signup({ email: user.email, firstName: "<script>" })).status, 400);
});

test("asking for a verification email reveals nothing about the address", async () => {
  const { user: verified } = await createUser();
  const { user: waiting } = await createUser({ isEmailVerified: false, lastVerificationEmailSent: new Date() });
  const replies = [];
  for (const email of ["nobody@example.com", verified.email, waiting.email]) {
    const reply = await resend(email);
    replies.push(JSON.stringify([reply.status, reply.data]));
  }
  assert.equal(new Set(replies).size, 1);
});

test("a dead verification link sends a browser back to the app", async () => {
  const page = await fetch(server.url + "/api/auth/verify-email/nope", { headers: { Accept: "text/html" }, redirect: "manual" });
  assert.equal(page.status, 302);
  assert.match(page.headers.get("location"), /\/verify-email\?error=link$/);

  assert.equal((await server.request("GET", "/api/auth/verify-email/nope")).data.code, "INVALID_LINK");
});

test("a password reset also verifies the address it was sent to", async () => {
  const { user } = await createUser({ isEmailVerified: false });
  const token = user.generatePasswordResetToken();
  await user.save({ validateBeforeSave: false });

  await server.request("POST", `/api/auth/reset-password/${token}`, { body: { password: "Another1!pass" } });

  assert.equal((await server.request("POST", "/api/auth/login", { body: { email: user.email, password: "Another1!pass" } })).status, 200);
});
