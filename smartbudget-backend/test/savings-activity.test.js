import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { createUser, startTestServer } from "./support/server.js";
import SavingContribution from "../src/models/SavingContribution.js";
import SavingExecution from "../src/models/SavingExecution.js";
import SavingsGoal from "../src/models/SavingsGoal.js";

const PATH = "/api/savings/activity";
const id = () => new mongoose.Types.ObjectId();
const daysAgo = (days) => new Date(Date.now() - days * 864e5);

let server;
before(async () => (server = await startTestServer()));
after(async () => server?.stop());

// Inserted directly: nothing in the app can create these records yet.
const seed = async (user) => {
  const goal = id();
  await SavingsGoal.collection.insertOne({ _id: goal, user, name: "Laptop" });

  const contribution = (fields) => ({
    user, savingGoal: goal, currency: "NGN", source: "manual", reversedContribution: null, ...fields,
  });
  const execution = (fields) => ({
    user, savingGoal: goal, currency: "NGN", executionType: "scheduled", idempotencyKey: String(id()),
    executionKey: String(id()), ...fields,
  });

  await SavingContribution.collection.insertMany([
    contribution({ amount: 0.1, status: "completed", completedAt: new Date() }),
    contribution({ amount: 0.2, status: "completed", completedAt: new Date() }),
    contribution({ amount: 1000, status: "completed", completedAt: daysAgo(70) }),
    contribution({ amount: 50, status: "reversed", reversedAt: daysAgo(2), reversalReason: "Sent twice" }),
    // the ledger entry for that reversal
    contribution({ amount: 50, status: "reversed", reversedAt: daysAgo(2), reversedContribution: id() }),
  ]);
  await SavingExecution.collection.insertMany([
    execution({ amount: 500, status: "failed", scheduledFor: daysAgo(1), failureMessage: "Insufficient funds" }),
    execution({ amount: 500, status: "pending", scheduledFor: daysAgo(3) }),
    execution({ amount: 0.1, status: "successful", scheduledFor: new Date() }),
  ]);
};

test("requires a signed-in user", async () => {
  assert.equal((await server.request("GET", PATH)).status, 401);
});

test("merges contributions and scheduled saves, newest first, with exact totals", async () => {
  const { user, token } = await createUser();
  await seed(user._id);

  const { data } = (await server.request("GET", PATH, { token })).data;

  assert.equal(data.pagination.total, 6);
  assert.deepEqual(data.items.map((item) => item.status), [
    "completed", "completed", "failed", "reversed", "pending", "completed",
  ]);
  assert.equal(data.items[2].note, "Insufficient funds");
  assert.equal(data.items[2].goal.name, "Laptop");
  assert.deepEqual(data.totals, { savedAllTime: 1000.3, savedThisMonth: 0.3, pendingCount: 1 });
});

test("filters by view and pages through results", async () => {
  const { user, token } = await createUser();
  await seed(user._id);
  const get = async (query) => (await server.request("GET", `${PATH}?${query}`, { token })).data.data;

  assert.equal((await get("view=unsuccessful")).pagination.total, 2);
  const second = await get("view=completed&limit=2&page=2");
  assert.deepEqual(second.items.map((item) => item.amount), [1000]);
  assert.equal(second.pagination.totalPages, 2);
});

test("never shows another user's records, and rejects an unknown view", async () => {
  const owner = await createUser();
  await seed(owner.user._id);
  const { token } = await createUser();

  const mine = (await server.request("GET", `${PATH}?user=${owner.user._id}`, { token })).data.data;
  assert.equal(mine.pagination.total, 0);
  assert.equal(mine.totals.savedAllTime, 0);
  assert.equal((await server.request("GET", `${PATH}?view=__proto__`, { token })).status, 400);
});

test("the execution list works once records exist", async () => {
  const { user, token } = await createUser();
  await seed(user._id);

  const list = await server.request("GET", "/api/savings/executions", { token });
  assert.equal(list.status, 200, JSON.stringify(list.data));

  const one = await server.request("GET", `/api/savings/executions/${list.data.data.data[0].id ?? list.data.data.data[0]._id}`, { token });
  assert.equal(one.status, 200, JSON.stringify(one.data));
});
