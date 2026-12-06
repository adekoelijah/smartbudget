import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createUser, startTestServer } from "./support/server.js";
import SavingContribution from "../src/models/SavingContribution.js";

let server;
before(async () => {
  server = await startTestServer();
  await SavingContribution.init();
});
after(async () => server?.stop());

const call = (token, method, path, body) => server.request(method, `/api/savings${path}`, { token, body });
const day = (offset) => new Date(Date.now() + offset * 864e5).toISOString().slice(0, 10);

const setup = async () => {
  const { token } = await createUser();
  const goal = (await call(token, "POST", "/goals", { name: "Laptop", targetAmount: 10000, targetDate: day(200) })).data.data;
  const id = goal._id ?? goal.id;
  const add = (type, amount) => call(token, "POST", `/goals/${id}/entries`, { type, amount, idempotencyKey: crypto.randomUUID() });
  return { token, id, add };
};

test("recent saving per goal nets withdrawals and ignores undone entries", async () => {
  const { token, id, add } = await setup();
  await add("deposit", 500.1);
  await add("deposit", 200.2);
  await add("withdrawal", 100);
  const undone = (await add("deposit", 999)).data.data;
  await call(token, "POST", `/goals/${id}/entries/${undone.id}/reverse`);

  const rows = (await call(token, "GET", "/goals/pace")).data.data;
  assert.deepEqual(rows, [{ goalId: String(id), saved: 600.3 }]);
});

test("old entries do not count", async () => {
  const { token, id, add } = await setup();
  const entry = (await add("deposit", 300)).data.data;
  await SavingContribution.updateOne({ _id: entry.id }, { completedAt: new Date(Date.now() - 200 * 864e5) });

  assert.deepEqual((await call(token, "GET", "/goals/pace")).data.data.filter((row) => row.goalId === String(id)), []);
});

test("the pace endpoint needs a sign-in and shows only the caller's goals", async () => {
  assert.equal((await server.request("GET", "/api/savings/goals/pace")).status, 401);

  const a = await setup();
  await a.add("deposit", 100);
  const other = await createUser();

  assert.equal((await call(a.token, "GET", "/goals/pace")).data.data.length, 1);
  assert.deepEqual((await call(other.token, "GET", "/goals/pace")).data.data, []);
});
