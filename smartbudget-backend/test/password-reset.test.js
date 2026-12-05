import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createUser, startTestServer } from "./support/server.js";
import Notification from "../src/models/Notification.js";
import User from "../src/models/User.js";
import redactUrl from "../src/utils/redactUrl.js";

let server;
before(async () => {
  server = await startTestServer();
});
after(async () => server?.stop());

const forgot = (email) => server.request("POST", "/api/auth/forgot-password", { body: { email } });
const reset = (token, password) => server.request("POST", `/api/auth/reset-password/${token}`, { body: { password } });
const linkFor = async (user) => {
  const token = user.generatePasswordResetToken();
  await user.save({ validateBeforeSave: false });
  return token;
};

test("asking for a reset link reveals nothing, and is not repeated within a minute", async () => {
  const { user } = await createUser();
  const { user: social } = await createUser({ authProvider: "google", password: undefined });

  const replies = [];
  for (const email of [user.email, "nobody@example.com", social.email]) replies.push(JSON.stringify((await forgot(email)).data));
  const issued = (await User.findById(user._id).select("+passwordResetToken")).passwordResetToken;
  replies.push(JSON.stringify((await forgot(user.email)).data));

  assert.equal(new Set(replies).size, 1);
  assert.equal((await User.findById(user._id).select("+passwordResetToken")).passwordResetToken, issued);
  assert.equal((await forgot({ $ne: null })).status, 400);
});

test("reset refuses bad input and dead links with a readable 400", async () => {
  const { user } = await createUser();
  const token = await linkFor(user);

  for (const password of [["Another1!pass"], 12345678, "Aa1!" + "x".repeat(130)]) {
    const reply = await reset(token, password);
    assert.equal(reply.status, 400, String(password).slice(0, 30));
    assert.equal(reply.data.code, "VALIDATION_ERROR");
  }
  assert.equal((await reset("nope", "Another1!pass")).data.code, "INVALID_LINK");
});

test("a reset link works once, and the owner is told", async () => {
  const { user, token: session } = await createUser();
  const token = await linkFor(user);

  assert.equal((await reset(token, "Another1!pass")).status, 200);
  assert.equal((await reset(token, "Third1!password")).data.code, "INVALID_LINK");
  assert.equal((await server.request("GET", "/api/auth/me", { token: session })).status, 401);
  assert.equal(await Notification.countDocuments({ user: user._id, type: "security" }), 1);
});

test("one-time tokens are kept out of request logs", () => {
  assert.equal(redactUrl("/api/auth/reset-password/abc123"), "/api/auth/reset-password/[hidden]");
  assert.equal(redactUrl("/api/auth/verify-email/abc123?x=1"), "/api/auth/verify-email/[hidden]?x=1");
  assert.equal(redactUrl("/api/transactions"), "/api/transactions");
});
