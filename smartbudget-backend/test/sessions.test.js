import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { PASSWORD, createUser, startTestServer } from "./support/server.js";

let app;
before(async () => {
  app = await startTestServer();
});
after(() => app.stop());

const signIn = async (email, password = PASSWORD) => {
  const res = await app.request("POST", "/api/auth/login", { body: { email, password } });
  assert.equal(res.status, 200, JSON.stringify(res.data));
  return { token: res.data.token, cookie: res.headers.get("set-cookie").split(";")[0] };
};
const me = async (s) => (await app.request("GET", "/api/auth/me", { token: s.token })).status;
const refresh = async (s) =>
  (await app.request("POST", "/api/auth/refresh-token", { cookie: s.cookie })).status;

test("CR-04: changing the password ends every session", async () => {
  const { user } = await createUser();
  const phone = await signIn(user.email);
  const laptop = await signIn(user.email);
  assert.equal(await refresh(phone), 200);

  const res = await app.request("PUT", "/api/auth/change-password", {
    token: laptop.token,
    body: { currentPassword: PASSWORD, newPassword: "N3w-Passw0rd!" },
  });
  assert.equal(res.status, 200, JSON.stringify(res.data));

  for (const session of [phone, laptop]) {
    assert.equal(await me(session), 401);
    assert.equal(await refresh(session), 401);
  }
});

test("CR-04: resetting the password ends existing sessions", async () => {
  const { user } = await createUser();
  const stolen = await signIn(user.email);

  const resetToken = crypto.randomBytes(32).toString("hex");
  user.passwordResetToken = crypto.createHash("sha256").update(resetToken).digest("hex");
  user.passwordResetExpiry = new Date(Date.now() + 60_000);
  await user.save();

  const res = await app.request("POST", `/api/auth/reset-password/${resetToken}`, {
    body: { password: "N3w-Passw0rd!" },
  });
  assert.equal(res.status, 200, JSON.stringify(res.data));
  assert.equal(await me(stolen), 401);
  assert.equal(await refresh(stolen), 401);
});

test("CR-04: logout ends only that session, including its refresh token", async () => {
  const { user } = await createUser();
  const first = await signIn(user.email);
  const second = await signIn(user.email);

  const res = await app.request("POST", "/api/auth/logout", { token: first.token, cookie: first.cookie });
  assert.equal(res.status, 200);

  assert.equal(await refresh(first), 401);
  assert.equal(await me(first), 401);
  assert.equal(await me(second), 200);
  assert.equal(await refresh(second), 200);
});
