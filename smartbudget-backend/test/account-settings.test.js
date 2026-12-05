import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createUser, startTestServer } from "./support/server.js";
import Notification from "../src/models/Notification.js";
import Session from "../src/models/Session.js";
import User from "../src/models/User.js";
import generateToken from "../src/utils/generateToken.js";
import describeDevice from "../src/utils/describeDevice.js";

let server;
before(async () => (server = await startTestServer()));
after(async () => server?.stop());

const call = (token, method, path, body) => server.request(method, `/api${path}`, { token, body });

const signInAgain = async (user, device) => {
  const session = await Session.create({
    user: user._id, device, refreshTokenHash: crypto.randomUUID(), expiresAt: new Date(Date.now() + 3_600_000),
  });
  return { id: String(session._id), token: generateToken(user._id, session._id) };
};

const PHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Safari/604.1";

test("devices are named from the browser string", () => {
  assert.equal(describeDevice(PHONE), "Safari on iPhone");
  assert.equal(describeDevice("Mozilla/5.0 (Windows NT 10.0) Chrome/120.0 Safari/537.36 Edg/120.0"), "Edge on Windows");
  assert.equal(describeDevice(undefined), "Unknown device");
});

test("a user sees their own devices and can sign one out", async () => {
  const { user, token } = await createUser();
  const stranger = await createUser();
  const phone = await signInAgain(user, PHONE);

  const list = (await call(token, "GET", "/auth/sessions")).data.data;
  assert.deepEqual(list.map((item) => item.isCurrent), [true, false]);
  assert.equal(list[1].device, "Safari on iPhone");
  assert.ok(!("refreshTokenHash" in list[1]));

  assert.equal((await call(stranger.token, "DELETE", `/auth/sessions/${phone.id}`)).status, 404);
  assert.equal((await call(token, "DELETE", "/auth/sessions/nonsense")).status, 404);
  assert.equal((await call(token, "DELETE", `/auth/sessions/${list[0].id}`)).status, 400);

  assert.equal((await call(token, "DELETE", `/auth/sessions/${phone.id}`)).status, 200);
  assert.equal((await call(phone.token, "GET", "/auth/me")).status, 401);
  assert.equal((await call(token, "GET", "/auth/me")).status, 200);
});

test("signing out other devices keeps this one and other users", async () => {
  const { user, token } = await createUser();
  const stranger = await createUser();
  const phone = await signInAgain(user, PHONE);

  assert.equal((await call(token, "POST", "/auth/sessions/revoke-others")).data.data.count, 1);
  assert.equal((await call(phone.token, "GET", "/auth/me")).status, 401);
  assert.equal((await call(token, "GET", "/auth/me")).status, 200);
  assert.equal((await call(stranger.token, "GET", "/auth/me")).status, 200);
});

test("an unknown time zone is refused", async () => {
  const { token } = await createUser();

  for (const method of ["PUT", "PATCH"]) {
    const body = method === "PUT" ? { regional: { timezone: "Mars/Olympus" } } : { "regional.timezone": "Mars/Olympus" };
    assert.equal((await call(token, method, "/preferences", body)).status, 400, method);
  }

  const saved = await call(token, "PUT", "/preferences", { regional: { timezone: "Europe/London" } });
  assert.equal(saved.data.settings.regional.timezone, "Europe/London");
});

test("a profile update rejects non-text names and ignores an avatar address", async () => {
  const { user, token } = await createUser();

  assert.equal((await call(token, "PUT", "/users/profile", { firstName: 42 })).status, 400);
  assert.equal((await call(token, "PUT", "/users/profile", { firstName: "x".repeat(500) })).status, 400);
  assert.equal((await call(token, "PUT", "/users/profile", { firstName: "Ada", avatar: "javascript:alert(1)" })).status, 200);

  const saved = await User.findById(user._id);
  assert.equal(saved.firstName, "Ada");
  assert.ok(!saved.avatar);
});

test("transaction notifications can be turned off", async () => {
  const { user, token } = await createUser();
  const record = () => call(token, "POST", "/transactions", { title: "Lunch", amount: 10, type: "expense" });
  const count = () => Notification.countDocuments({ $or: [{ user: user._id }, { userId: user._id }] });

  await record();
  assert.equal(await count(), 1);

  const put = await call(token, "PUT", "/notifications/preferences", { financial: { transactionAlerts: false } });
  assert.equal(put.data.settings.financial.transactionAlerts, false);

  assert.equal((await record()).status < 300, true);
  assert.equal(await count(), 1);
});

test("the signed-in user sees an email change that is waiting for confirmation", async () => {
  const { user, token } = await createUser();
  await User.updateOne({ _id: user._id }, { pendingEmail: "new@example.com" });

  assert.equal((await call(token, "GET", "/auth/me")).data.user.pendingEmail, "new@example.com");
});
