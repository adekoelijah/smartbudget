import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createUser, startTestServer } from "./support/server.js";
import SavingsGoal from "../src/models/SavingsGoal.js";

const PATH = "/api/savings/goals";
const day = (offset) => new Date(Date.now() + offset * 864e5).toISOString().slice(0, 10);
const goal = (extra = {}) => ({ name: "Laptop", targetAmount: 900000, targetDate: day(300), ...extra });

let server;
before(async () => (server = await startTestServer()));
after(async () => server?.stop());

const call = (token, method, path = "", body) => server.request(method, PATH + path, { token, body });

test("invalid goals are rejected with 400 and a readable message", async () => {
  const { token } = await createUser();

  for (const extra of [
    { targetDate: day(-5) },
    { targetDate: undefined },
    { name: "a" },
    { category: "nope" },
    { targetAmount: 1e30 },
    { targetAmount: 10.005 },
    { targetAmount: -1 },
    { plannedContributionAmount: 1e30 },
    { currency: "ZZZ" },
  ]) {
    const res = await call(token, "POST", "", goal(extra));
    assert.equal(res.status, 400, `${JSON.stringify(extra)} gave ${res.status} ${res.data?.message}`);
    assert.doesNotMatch(res.data.message, /validation failed/i);
  }
});

test("search text is matched literally", async () => {
  const { token } = await createUser();
  await call(token, "POST", "", goal({ name: "Car (used)" }));
  await call(token, "POST", "", goal({ name: "House" }));

  const res = await call(token, "GET", "?search=(");
  assert.equal(res.status, 200, res.data?.message);
  assert.deepEqual(res.data.data.map((item) => item.name), ["Car (used)"]);
  assert.equal((await call(token, "GET", "?search=.*")).data.data.length, 0);
});

test("editing cannot move the date into the past or relabel saved money", async () => {
  const { token } = await createUser();
  const { _id } = (await call(token, "POST", "", goal())).data.data;
  // A start date in the past, so that only the new rule can reject yesterday.
  await SavingsGoal.collection.updateOne(
    { _id: (await SavingsGoal.findById(_id))._id },
    { $set: { startDate: new Date(Date.now() - 30 * 864e5) } }
  );

  assert.equal((await call(token, "PATCH", `/${_id}`, { targetDate: day(-1) })).status, 400);

  await SavingsGoal.updateOne({ _id }, { $set: { currentAmount: 500 } });
  assert.equal((await call(token, "PATCH", `/${_id}`, { currency: "USD" })).status, 409);
  assert.equal((await call(token, "PATCH", `/${_id}`, { currency: "NGN", name: "New name" })).status, 200);
});

test("an overdue goal can still be renamed", async () => {
  const { token } = await createUser();
  const { _id } = (await call(token, "POST", "", goal())).data.data;
  await SavingsGoal.collection.updateOne(
    { _id: (await SavingsGoal.findById(_id))._id },
    { $set: { startDate: new Date(Date.now() - 60 * 864e5), targetDate: new Date(Date.now() - 864e5) } }
  );

  const res = await call(token, "PATCH", `/${_id}`, { name: "Late laptop" });
  assert.equal(res.status, 200, res.data?.message);
});
