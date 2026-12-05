import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createUser, PASSWORD, startTestServer } from "./support/server.js";
import Notification from "../src/models/Notification.js";
import Session from "../src/models/Session.js";
import User from "../src/models/User.js";

let server;
before(async () => {
  server = await startTestServer();
});
after(async () => server?.stop());

const login = (email, password = PASSWORD) => server.request("POST", "/api/auth/login", { body: { email, password } });
const alerts = (user) => Notification.countDocuments({ user: user._id, type: "security" });

test("malformed sign-in input is a 400, not a server error", async () => {
  for (const body of [{ email: { $ne: null }, password: PASSWORD }, { email: "a@example.com", password: 12345678 }, { email: "a@example.com", password: "x".repeat(129) }, {}]) {
    const reply = await server.request("POST", "/api/auth/login", { body });
    assert.equal(reply.status, 400, JSON.stringify(body).slice(0, 60));
    assert.equal(reply.data.code, "VALIDATION_ERROR");
  }
});

test("a paused account answers like an unknown one and its owner is told once", async () => {
  const { user } = await createUser();
  for (let i = 0; i < 5; i += 1) await login(user.email, "WrongPass1!");

  const unknown = await login("nobody@example.com", "WrongPass1!");
  for (const reply of [await login(user.email, "WrongPass1!"), await login(user.email)]) {
    assert.equal(reply.status, 401);
    assert.deepEqual(reply.data, unknown.data);
  }
  assert.equal(await alerts(user), 1);
});

test("resetting the password lifts the pause", async () => {
  const { user } = await createUser();
  await User.updateOne({ _id: user._id }, { loginAttempts: 5, lockUntil: new Date(Date.now() + 60_000) });
  const stored = await User.findById(user._id);
  const resetToken = stored.generatePasswordResetToken();
  await stored.save({ validateBeforeSave: false });

  await server.request("POST", `/api/auth/reset-password/${resetToken}`, { body: { password: "Another1!pass" } });

  assert.equal((await login(user.email, "Another1!pass")).status, 200);
});

test("a disabled account cannot sign in or keep using a session", async () => {
  const { user, token } = await createUser({ status: "suspended" });

  const reply = await login(user.email);
  assert.equal(reply.status, 403);
  assert.equal(reply.data.code, "ACCOUNT_DISABLED");
  assert.equal((await server.request("GET", "/api/auth/me", { token })).status, 401);
});

test("an unverified address is named only after the right password", async () => {
  const { user } = await createUser({ isEmailVerified: false });

  assert.equal((await login(user.email)).data.code, "EMAIL_NOT_VERIFIED");
});

test("only an unfamiliar device raises a sign-in alert, and replies are not cached", async () => {
  const { user } = await createUser();
  await Session.deleteMany({ user: user._id });
  const from = (agent) =>
    fetch(`${server.url}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "User-Agent": agent },
      body: JSON.stringify({ email: user.email, password: PASSWORD }),
    });
  const windows = "Mozilla/5.0 (Windows NT 10.0) Chrome/130.0";

  const first = await from(windows);
  assert.equal(first.headers.get("cache-control"), "no-store");
  await from(windows.replace("130", "131"));
  assert.equal(await alerts(user), 0);

  await from("Mozilla/5.0 (iPhone) Version/18 Safari/605");
  assert.equal(await alerts(user), 1);
});
