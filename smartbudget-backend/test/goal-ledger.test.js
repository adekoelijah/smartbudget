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

const setup = async (target = 1000, extra = {}) => {
  const { token, user } = await createUser();
  const goal = (await call(token, "POST", "/goals", { name: "Laptop", targetAmount: target, targetDate: day(200), ...extra })).data.data;
  const path = `/goals/${goal._id ?? goal.id}`;
  const add = (type, amount, extra = {}) =>
    call(token, "POST", `${path}/entries`, { type, amount, idempotencyKey: crypto.randomUUID(), ...extra });
  const read = async () => (await call(token, "GET", path)).data.data;
  const saved = async () => Number((await read()).currentAmount.$numberDecimal);
  return { token, user, path, add, read, saved };
};

const activity = async (token) => (await call(token, "GET", "/activity")).data.data;

test("deposits and withdrawals change the saved amount without drifting", async () => {
  const { token, add, saved } = await setup();

  assert.equal((await add("deposit", 0.1)).status, 201);
  await add("deposit", 0.2);
  assert.equal(await saved(), 0.3);
  assert.equal((await add("withdrawal", 0.3)).status, 201);
  assert.equal(await saved(), 0);

  await add("deposit", 500);
  await add("withdrawal", 120);
  const { totals, items } = await activity(token);
  assert.equal(totals.savedAllTime, 380);
  assert.equal(totals.savedThisMonth, 380);
  assert.equal(items[0].type, "withdrawal");
});

test("a repeated request is recorded once", async () => {
  const { add, saved } = await setup();
  const idempotencyKey = crypto.randomUUID();

  const results = await Promise.all([1, 2, 3].map(() => add("deposit", 100, { idempotencyKey })));
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 200, 201]);
  assert.equal(await saved(), 100);
  assert.equal((await add("deposit", 200, { idempotencyKey })).status, 409);
});

test("two withdrawals cannot take the same money", async () => {
  const { add, saved } = await setup();
  await add("deposit", 100);

  const results = await Promise.all([add("withdrawal", 80), add("withdrawal", 80)]);
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
  assert.equal(await saved(), 20);
});

test("impossible entries are refused with a reason", async () => {
  const { add, saved } = await setup(1000, { allowExtraContributions: false });

  for (const [type, amount, extra, status] of [
    ["deposit", -5, {}, 400],
    ["deposit", "100", {}, 400],
    ["deposit", 1.005, {}, 400],
    ["gift", 10, {}, 400],
    ["deposit", 10, { date: day(3) }, 400],
    ["deposit", 10, { date: "2026-02-31" }, 400],
    ["deposit", 10, { idempotencyKey: "" }, 400],
    ["deposit", 1001, {}, 409],
    ["withdrawal", 1, {}, 409],
  ]) {
    const response = await add(type, amount, extra);
    assert.equal(response.status, status, `${type} ${amount} ${JSON.stringify(extra)}`);
    assert.ok(response.data.message);
  }
  assert.equal(await saved(), 0);
});

test("saving past the target is recorded in full unless the goal forbids it", async () => {
  const { add, saved } = await setup(100);

  assert.equal((await add("deposit", 150)).status, 201);
  assert.equal(await saved(), 150);
});

test("reaching the target completes a goal, and taking money out reopens it", async () => {
  const { add, read, saved } = await setup(300);

  await add("deposit", 300);
  assert.equal((await read()).status, "completed");
  assert.equal((await add("deposit", 1)).status, 409);

  await add("withdrawal", 50);
  assert.equal((await read()).status, "active");
  assert.equal(await saved(), 250);
});

test("a mistake can be undone once, and the history keeps it", async () => {
  const { token, path, add, saved } = await setup();
  const first = (await add("deposit", 400, { date: day(-40), note: "From salary" })).data.data;
  const out = (await add("withdrawal", 300)).data.data;
  const undo = (id) => call(token, "POST", `${path}/entries/${id}/reverse`);

  assert.equal((await undo(first.id)).status, 409);
  assert.equal((await undo(out.id)).status, 200);
  assert.equal((await undo(out.id)).status, 409);
  assert.equal((await undo(first.id)).status, 200);
  assert.equal(await saved(), 0);
  assert.equal((await activity(token)).totals.savedAllTime, 0);

  const history = (await call(token, "GET", `${path}/entries`)).data.data;
  assert.deepEqual(history.map((entry) => entry.status), ["reversed", "reversed"]);
});

test("another user's goal and entries are not found", async () => {
  const { path, add } = await setup();
  const entry = (await add("deposit", 50)).data.data;
  const { token } = await createUser();

  assert.equal((await call(token, "GET", `${path}/entries`)).status, 404);
  assert.equal((await call(token, "POST", `${path}/entries`, { type: "withdrawal", amount: 1, idempotencyKey: crypto.randomUUID() })).status, 404);
  assert.equal((await call(token, "POST", `${path}/entries/${entry.id}/reverse`)).status, 404);
});

test("a goal holding money cannot be deleted", async () => {
  const { token, path, add } = await setup();
  await add("deposit", 50);
  await call(token, "POST", `${path}/cancel`);

  assert.equal((await call(token, "DELETE", path)).status, 409);
  assert.equal((await add("deposit", 1)).status, 409);
  assert.equal((await add("withdrawal", 50)).status, 201);
  assert.equal((await call(token, "DELETE", path)).status, 200);
});
