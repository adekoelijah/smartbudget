import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createUser, startTestServer } from "./support/server.js";
import SavingAccount from "../src/models/SavingAccount.js";
import SavingPlan from "../src/models/SavingPlan.js";

let server;
before(async () => (server = await startTestServer()));
after(async () => server?.stop());

const day = (offset) => new Date(Date.now() + offset * 864e5).toISOString().slice(0, 10);

const setup = async () => {
  const { user, token } = await createUser();
  const call = (method, path, body) => server.request(method, `/api/savings${path}`, { token, body });
  const goal = (await call("POST", "/goals", { name: "Laptop", targetAmount: 900000, targetDate: day(300) })).data.data;
  // What the plan form sends.
  const plan = (contribution, extra = {}) =>
    call("POST", "/plans", {
      name: "Monthly laptop", goal: goal._id, planType: "fixed_amount", status: "active",
      target: { amount: 900000, currency: "NGN", targetDate: goal.targetDate },
      contribution: { method: "manual", frequency: "monthly", amount: 5000, dayOfMonth: 5, ...contribution },
      ...extra,
    });
  return { user, call, goal, plan };
};

test("a plan can be created without a saving account", async () => {
  const { plan } = await setup();

  const res = await plan();

  assert.equal(res.status, 201, res.data?.message);
  assert.equal(res.data.data.status, "active");
  assert.equal(res.data.data.savingAccount, null);
});

test("someone else's saving account is refused", async () => {
  const { plan } = await setup();
  const other = await createUser();
  const { insertedId } = await SavingAccount.collection.insertOne({ user: other.user._id });

  assert.equal((await plan({}, { savingAccount: String(insertedId) })).status, 404);
});

test("an incomplete schedule is a 400 with a readable message", async () => {
  const { plan } = await setup();

  const res = await plan({ frequency: "weekly", dayOfMonth: undefined });

  assert.equal(res.status, 400, res.data?.message);
  assert.match(res.data.message, /day of week/i);
  assert.equal((await plan({ frequency: "weekly", dayOfWeek: "monday" })).status, 201);
});

test("editing cannot change status, ownership or automation", async () => {
  const { call, plan } = await setup();
  const { _id } = (await plan({}, { status: "draft" })).data.data;

  const res = await call("PUT", `/plans/${_id}`, {
    name: "Renamed", status: "completed", activatedAt: day(-900),
    createdBy: "64b000000000000000000000", automation: { enabled: true },
    contribution: { method: "manual", frequency: "weekly", amount: 2000, dayOfWeek: "friday" },
  });

  assert.equal(res.status, 200, res.data?.message);
  const saved = await SavingPlan.findById(_id);
  assert.equal(saved.name, "Renamed");
  assert.equal(saved.contribution.frequency, "weekly");
  assert.equal(saved.status, "draft");
  assert.equal(saved.activatedAt, null);
  assert.equal(saved.automation?.enabled, false);
  assert.notEqual(String(saved.createdBy), "64b000000000000000000000");
});

test("the form needs no target, and a partial edit keeps other settings", async () => {
  const { call, goal } = await setup();
  const created = await call("POST", "/plans", {
    name: "Weekly", goal: goal._id, planType: "fixed_amount", status: "active",
    contribution: { method: "manual", frequency: "weekly", amount: 2000, dayOfWeek: "monday", minimumAmount: 500 },
  });
  assert.equal(created.status, 201, created.data?.message);
  assert.equal(Number(created.data.data.target.amount.$numberDecimal), 900000);

  const res = await call("PUT", `/plans/${created.data.data._id}`, { contribution: { amount: 3000 } });

  assert.equal(res.status, 200, res.data?.message);
  const { contribution } = await SavingPlan.findById(created.data.data._id);
  assert.equal(Number(contribution.amount), 3000);
  assert.equal(contribution.dayOfWeek, "monday");
  assert.equal(Number(contribution.minimumAmount), 500);
});

test("a draft can be started, paused, resumed and cancelled", async () => {
  const { call, plan } = await setup();
  const { _id } = (await plan({}, { status: "draft" })).data.data;

  for (const [action, status] of [["activate", "active"], ["pause", "paused"], ["resume", "active"], ["cancel", "cancelled"]]) {
    const res = await call("POST", `/plans/${_id}/${action}`);
    assert.equal(res.status, 200, `${action}: ${res.data?.message}`);
    assert.equal(res.data.data.status, status);
  }
});

test("a plan whose goal was deleted can still be cancelled", async () => {
  const { call, goal, plan } = await setup();
  const { _id } = (await plan()).data.data;
  await call("POST", `/goals/${goal._id}/pause`);
  assert.equal((await call("DELETE", `/goals/${goal._id}`)).status, 200);

  const res = await call("POST", `/plans/${_id}/cancel`);

  assert.equal(res.status, 200, res.data?.message);
});
