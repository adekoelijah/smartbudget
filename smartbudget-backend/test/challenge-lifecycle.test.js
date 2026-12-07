import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createUser, startTestServer } from "./support/server.js";
import SavingsChallenge from "../src/models/SavingsChallenge.js";
import SavingsGoal from "../src/models/SavingsGoal.js";

let server;
before(async () => (server = await startTestServer()));
after(async () => server?.stop());

const day = (offset) => new Date(Date.now() + offset * 864e5).toISOString().slice(0, 10);
const api = (token, method, path, body) => server.request(method, `/api/savings${path}`, { token, body });

const setup = async ({ goalTarget = 1000 } = {}) => {
  const { token } = await createUser();
  const goal = (await api(token, "POST", "/goals", { name: "Laptop", targetAmount: goalTarget, targetDate: day(200) })).data.data;
  const goalId = goal._id ?? goal.id;
  const challenge = async (extra = {}) => {
    const res = await api(token, "POST", "/challenges", {
      name: "Save 300", challengeType: "fixed_amount", target: { targetAmount: 300 }, frequency: { type: "weekly" },
      startDate: day(0), endDate: day(30), savingGoal: goalId, ...extra,
    });
    return res;
  };
  const start = async (extra) => {
    const created = (await challenge(extra)).data.data;
    await api(token, "POST", `/challenges/${created._id}/activate`);
    return created._id;
  };
  const deposit = (amount) => api(token, "POST", `/goals/${goalId}/entries`, { type: "deposit", amount, idempotencyKey: crypto.randomUUID() });
  const withdraw = (amount) => api(token, "POST", `/goals/${goalId}/entries`, { type: "withdrawal", amount, idempotencyKey: crypto.randomUUID() });
  const read = async (id) => (await api(token, "GET", `/challenges/${id}`)).data.data;
  return { token, goalId, challenge, start, deposit, withdraw, read };
};

test("a challenge must be tied to one of the caller's open goals it can actually finish", async () => {
  const { token, goalId, challenge } = await setup({ goalTarget: 1000 });
  const stranger = await setup();

  assert.equal((await challenge({ savingGoal: undefined })).data.code, "GOAL_REQUIRED");
  assert.equal((await challenge({ savingGoal: stranger.goalId })).status, 404);
  // Goals accept extra money by default, so a bigger target is fine there.
  assert.equal((await challenge({ target: { targetAmount: 5000 } })).status, 201);
  await SavingsGoal.updateOne({ _id: goalId }, { allowExtraContributions: false });
  const tooBig = await challenge({ target: { targetAmount: 5000 } });
  assert.equal(tooBig.status, 409);
  assert.equal(tooBig.data.code, "TARGET_ABOVE_GOAL");
  assert.equal((await challenge()).status, 201);
  assert.ok(token);
});

test("deposits on the goal count towards the challenge and finish it", async () => {
  const { start, deposit, read } = await setup();
  const id = await start();

  assert.equal((await deposit(100)).status, 201);
  assert.equal((await read(id)).progress.contributedAmount, 100);

  // More than what is left still counts, and completes the challenge.
  assert.equal((await deposit(250)).status, 201);
  const done = await read(id);
  assert.equal(done.status, "completed");
  assert.ok(done.progress.contributedAmount >= 300);
});

test("withdrawals do not reduce a challenge, and drafts do not receive deposits", async () => {
  const { challenge, start, deposit, withdraw, read } = await setup();
  const draft = (await challenge()).data.data;
  await deposit(50);
  assert.equal((await read(draft._id)).progress.contributedAmount, 0);

  const id = await start();
  await deposit(100);
  await withdraw(60);
  assert.equal((await read(id)).progress.contributedAmount, 100);
});

test("undoing a deposit takes it out of an open challenge, but not out of a finished one", async () => {
  const { token, goalId, start, deposit, read } = await setup();
  const id = await start();
  const first = (await deposit(100)).data.data;
  assert.equal((await api(token, "POST", `/goals/${goalId}/entries/${first.id}/reverse`)).status, 200);
  assert.equal((await read(id)).progress.contributedAmount, 0);

  const finishing = (await deposit(300)).data.data;
  assert.equal((await read(id)).status, "completed");
  const blocked = await api(token, "POST", `/goals/${goalId}/entries/${finishing.id}/reverse`);
  assert.equal(blocked.status, 409);
  assert.equal(blocked.data.code, "ENTRY_IN_CHALLENGE");
});

test("a challenge past its end date is closed as expired, not left running", async () => {
  const { token, start, deposit, read } = await setup();
  const overdue = await start();
  const endsToday = await start({ endDate: day(0) });
  const draft = (await api(token, "POST", "/challenges", {
    name: "Old", challengeType: "fixed_amount", target: { targetAmount: 100 }, frequency: { type: "weekly" },
    startDate: day(-40), endDate: day(-2), savingGoal: (await api(token, "GET", "/goals")).data.data[0]._id,
  })).data.data;

  await SavingsChallenge.updateOne({ _id: overdue }, { endDate: new Date(`${day(-2)}T00:00:00Z`) });

  const list = (await api(token, "GET", "/challenges")).data.data;
  const status = (id) => list.find((item) => item._id === String(id)).status;
  assert.equal(status(overdue), "expired");
  assert.equal(status(endsToday), "active");
  assert.equal(status(draft._id), "expired");

  // An expired challenge no longer receives deposits.
  await deposit(100);
  assert.equal((await read(overdue)).progress.contributedAmount, 0);
  assert.equal((await read(endsToday)).progress.contributedAmount, 100);
});

test("another user's deposits and challenges are not touched", async () => {
  const a = await setup();
  const b = await setup();
  const id = await a.start();
  await b.deposit(100);

  assert.equal((await a.read(id)).progress.contributedAmount, 0);
  assert.equal((await api(b.token, "GET", `/challenges/${id}`)).status, 404);
});
