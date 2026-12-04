import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import User from "../src/models/User.js";
import { createUser, startTestServer } from "./support/server.js";

let server;
before(async () => (server = await startTestServer()));
after(async () => server?.stop());

const draft = (overrides) =>
  new User({ firstName: "Ada", lastName: "Obi", email: "ada@example.com", ...overrides });

test("a local account needs a password and a Google account does not", async () => {
  await assert.rejects(draft({ authProvider: "local" }).validate(), /Password is required/);
  await draft({ authProvider: "google" }).validate();
});

test("missing names and email are validation errors, not crashes", async () => {
  await assert.rejects(draft({ firstName: null, email: null, authProvider: "google" }).validate(), {
    name: "ValidationError",
  });
});

test("names and email are cleaned up", () => {
  const user = draft({ firstName: "  Mary   Jane ", email: "  ADA@Example.com " });

  assert.equal(user.firstName, "Mary Jane");
  assert.equal(user.email, "ada@example.com");
});

test("name virtuals cope with a partial document", async () => {
  const { user } = await createUser({ firstName: "Ada", lastName: "Obi" });
  const partial = await User.findById(user._id).select("email");

  assert.equal(user.initials, "AO");
  assert.equal(partial.toJSON().fullName, "");
});

test("saving a user loaded without its password keeps the password", async () => {
  const { user } = await createUser();
  const loaded = await User.findById(user._id);
  loaded.lastLoginDevice = "test";
  await loaded.save();

  const stored = await User.findById(user._id).select("+password");
  assert.equal(await stored.comparePassword("Passw0rd!"), true);
});

test("JSON output hides secrets", async () => {
  const { user } = await createUser();
  user.generatePasswordResetToken();
  user.generateEmailVerificationToken();
  const json = user.toJSON();

  for (const field of ["password", "passwordResetToken", "passwordResetExpiry", "emailVerificationToken", "emailVerificationExpiry"]) {
    assert.equal(field in json, false, field);
  }
});

test("parallel failed logins are all counted and lock the account", async () => {
  const { user } = await createUser();
  const copies = await Promise.all(Array.from({ length: 5 }, () => User.findById(user._id)));
  await Promise.all(copies.map((copy) => copy.incLoginAttempts()));

  const stored = await User.findById(user._id);
  assert.equal(stored.loginAttempts, 5);
  assert.equal(stored.isLocked(), true);
});

test("a failed login after an expired lock starts a new count", async () => {
  const { user } = await createUser({ loginAttempts: 5, lockUntil: new Date(Date.now() - 1000) });
  await user.incLoginAttempts();

  const stored = await User.findById(user._id);
  assert.equal(stored.loginAttempts, 1);
  assert.equal(stored.isLocked(), false);
});
