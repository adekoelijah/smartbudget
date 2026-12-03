import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { createUser, startTestServer } from "./support/server.js";
import SavingExecution from "../src/models/SavingExecution.js";

let app;
before(async () => {
  app = await startTestServer();
});
after(() => app.stop());

// Inserted directly: these tests are about ownership and response shape.
const insertFailed = async (userId) => {
  const { insertedId } = await SavingExecution.collection.insertOne({
    user: userId,
    savingGoal: new mongoose.Types.ObjectId(),
    savingSchedule: new mongoose.Types.ObjectId(),
    // required by the model
    idempotencyKey: new mongoose.Types.ObjectId().toString(),
    scheduledFor: new Date(),
    sourceType: "internal_balance",
    executionType: "scheduled",
    executionKey: new mongoose.Types.ObjectId().toString(),
    scheduledAt: new Date(),
    amount: 500,
    currency: "NGN",
    status: "failed",
    attemptCount: 1,
    maxAttempts: 3,
  });
  return String(insertedId);
};

test("H-04: a user cannot retry another user's execution", async () => {
  const alice = await createUser();
  const bob = await createUser();
  const id = await insertFailed(alice.user._id);

  const res = await app.request("POST", `/api/savings/executions/${id}/retry`, { token: bob.token });

  assert.equal(res.status, 404);
  assert.equal((await SavingExecution.collection.findOne({ _id: new mongoose.Types.ObjectId(id) })).status, "failed");
});

test("H-13: execution responses carry data and proper status codes", async () => {
  const alice = await createUser();
  const missing = new mongoose.Types.ObjectId();

  const stats = await app.request("GET", "/api/savings/executions/stats", { token: alice.token });
  assert.equal(stats.status, 200);
  assert.notEqual(stats.data.data, null);

  const none = await app.request("POST", `/api/savings/executions/${missing}/retry`, { token: alice.token });
  assert.equal(none.status, 404);

  const bad = await app.request("POST", "/api/savings/executions", { token: alice.token, body: {} });
  assert.equal(bad.status, 400);
  assert.equal(bad.data.code, "SCHEDULE_ID_REQUIRED");
});

test("H-04: the owner can still retry", async () => {
  const alice = await createUser();
  const id = await insertFailed(alice.user._id);
  const res = await app.request("POST", `/api/savings/executions/${id}/retry`, { token: alice.token });
  assert.equal(res.status, 200, JSON.stringify(res.data));
  assert.equal(res.data.data.status, "pending");
});
