import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { OAuth2Client } from "google-auth-library";
import { createUser, PASSWORD, startTestServer } from "./support/server.js";
import User from "../src/models/User.js";

let server;
let profile;
before(async () => {
  process.env.GOOGLE_REDIRECT_URI = "http://api.example.com/api/auth/google/callback";
  process.env.FRONTEND_URL = "http://app.example.com";
  // Google is stubbed: nothing leaves the machine.
  OAuth2Client.prototype.getToken = async () => ({ tokens: { id_token: "id" } });
  OAuth2Client.prototype.verifyIdToken = async () => ({ getPayload: () => profile });
  server = await startTestServer();
});
after(async () => server?.stop());

const google = async (email, { state, verified = true } = {}) => {
  profile = { email, email_verified: verified, given_name: "Ada", family_name: "Obi" };
  const start = await server.request("GET", "/api/auth/google");
  const sent = new URL(start.headers.get("location")).searchParams.get("state");
  const cookie = start.headers.get("set-cookie").split(";")[0];
  return server.request("GET", `/api/auth/google/callback?code=abc&state=${state ?? sent}`, { cookie });
};

const login = (email, password) => server.request("POST", "/api/auth/login", { body: { email, password } });

test("M-02: Google sign-in needs a matching state and a verified email", async () => {
  const refused = async (options, reason) => {
    const reply = await google("g@example.com", options);
    assert.equal(reply.headers.get("location"), `http://app.example.com/login?error=${reason}`);
  };
  await refused({ state: "forged" }, "google_expired");
  await refused({ verified: false }, "google_unverified");
  assert.equal(await User.countDocuments({ email: "g@example.com" }), 0);

  const ok = await google("g@example.com");
  assert.equal(ok.status, 302);
  assert.match(ok.headers.get("location"), /\/auth\/success#token=/);
});

test("M-02: a verified password account keeps its password", async () => {
  const { user } = await createUser();
  assert.equal((await google(user.email)).status, 302);
  assert.equal((await login(user.email, PASSWORD)).status, 200);
});

test("M-02: an unverified password account loses the unproven password", async () => {
  const { user } = await createUser({ isEmailVerified: false });
  assert.equal((await google(user.email)).status, 302);
  assert.equal((await login(user.email, PASSWORD)).status, 401);
});

test("M-03: a wrong password reveals nothing about the account", async () => {
  const { user: unverified } = await createUser({ isEmailVerified: false });
  const { user: social } = await createUser({ authProvider: "google", password: undefined });
  const replies = [];
  for (const email of [unverified.email, social.email, "nobody@example.com"]) {
    const reply = await login(email, "WrongPass1!");
    replies.push([reply.status, reply.data.message]);
  }
  assert.equal(new Set(replies.map(JSON.stringify)).size, 1);
  assert.equal((await login(unverified.email, PASSWORD)).status, 403);
});

test("M-01: password reset requests are limited", async () => {
  let last;
  for (let i = 0; i < 6; i += 1) {
    last = await server.request("POST", "/api/auth/forgot-password", { body: { email: "nobody@example.com" } });
  }
  assert.equal(last.status, 429);
});
