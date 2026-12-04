import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { createUser, startTestServer } from "./support/server.js";
import SavingContribution from "../src/models/SavingContribution.js";
import SavingsGoal from "../src/models/SavingsGoal.js";
import { analyzeGoal } from "../src/services/savingsInsightService.js";

const PATH = "/api/savings/insights";
const daysFromNow = (days) => new Date(Date.now() + days * 864e5);
const money = (value) => mongoose.Types.Decimal128.fromString(String(value));

let server;
before(async () => (server = await startTestServer()));
after(async () => server?.stop());

// Inserted directly so that goals can start in the past.
const seedGoal = async (user, fields = {}) => {
  const _id = new mongoose.Types.ObjectId();
  await SavingsGoal.collection.insertOne({
    _id,
    user,
    name: "Laptop",
    status: "active",
    currency: "NGN",
    targetAmount: money(1000),
    currentAmount: money(500),
    startDate: daysFromNow(-100),
    targetDate: daysFromNow(100),
    isDeleted: false,
    createdAt: daysFromNow(-100),
    ...fields,
  });
  return _id;
};

const read = (token, path = "") => server.request("GET", PATH + path, { token });

test("requires a signed-in user", async () => {
  assert.equal((await server.request("GET", PATH)).status, 401);
});

test("returns one named verdict per goal, most urgent first", async () => {
  const { user, token } = await createUser();
  await seedGoal(user._id, { name: "On pace" });
  await seedGoal(user._id, { name: "Late", targetDate: daysFromNow(-2) });
  await seedGoal(user._id, { name: "Slow", currentAmount: money(400) });
  await seedGoal(user._id, { name: "Done", status: "completed", currentAmount: money(1000) });
  await seedGoal(user._id, { name: "Dropped", status: "cancelled" });
  await seedGoal(user._id, { name: "Removed", isDeleted: true });

  const res = await read(token);

  assert.equal(res.status, 200, res.data?.message);
  const { goals, insights, summary } = res.data.data;
  assert.deepEqual(goals.map((item) => [item.goal.name, item.standing]), [
    ["Late", "at_risk"],
    ["Slow", "attention"],
    ["On pace", "on_track"],
    ["Done", "completed"],
  ]);
  assert.deepEqual(summary, { totalGoals: 4, activeGoals: 3, completedGoals: 1, atRiskGoals: 1, goalsWithRisk: 2 });
  assert.ok(insights.every((item) => item.goalId && item.goalName));
});

test("settings that used to fail the whole request are accepted", async () => {
  const { user, token } = await createUser();
  await seedGoal(user._id, { contributionFrequency: "custom", plannedContributionAmount: money(100) });
  await seedGoal(user._id, { targetDate: daysFromNow(-100) });

  const res = await read(token);

  assert.equal(res.status, 200, res.data?.message);
  assert.equal(res.data.data.goals.length, 2);
});

test("counts only the user's own completed saves", async () => {
  const { user, token } = await createUser();
  const other = await createUser();
  const goal = await seedGoal(user._id);
  const save = (fields) => ({
    user: user._id, savingGoal: goal, amount: 100, currency: "NGN", status: "completed",
    completedAt: daysFromNow(-60), reversedContribution: null, ...fields,
  });
  await SavingContribution.collection.insertMany([
    save(),
    save({ status: "pending", completedAt: null }),
    save({ reversedContribution: new mongoose.Types.ObjectId() }),
    save({ user: other.user._id, completedAt: new Date() }),
  ]);

  const { insights } = (await read(token)).data.data;
  const quiet = insights.find((item) => item.title === "No recent saves");

  assert.match(quiet.message, /60 days ago/);
  assert.equal((await read(other.token)).data.data.goals.length, 0);
});

test("one goal can be read only by its owner", async () => {
  const { user, token } = await createUser();
  const other = await createUser();
  const goal = await seedGoal(user._id);

  const own = await read(token, `/goals/${goal}`);

  assert.equal(own.status, 200, own.data?.message);
  assert.equal(own.data.data.goal.name, "Laptop");
  assert.equal((await read(other.token, `/goals/${goal}`)).status, 404);
  assert.equal((await read(token, "/goals/nonsense")).status, 400);
});

test("summary and top insight match the dashboard", async () => {
  const { user, token } = await createUser();
  await seedGoal(user._id, { targetDate: daysFromNow(-2) });

  const top = await read(token, "/top");
  const summary = await read(token, "/summary");

  assert.equal(top.data.data.insight.title, "Target date has passed");
  assert.equal(summary.data.data.insights.critical, 1);
  assert.equal((await read(token, "?asOfDate=soon")).status, 400);
});

test("verdicts follow the schedule", () => {
  const verdict = (fields) =>
    analyzeGoal({
      goal: {
        _id: "g", name: "Rent", status: "active", currency: "NGN",
        targetAmount: 1200, currentAmount: 0,
        startDate: "2026-01-01T00:00:00Z", targetDate: "2026-12-31T00:00:00Z",
        ...fields,
      },
      asOfDate: "2026-07-02T00:00:00Z",
    });

  assert.equal(verdict().insights[0].title, "Nothing saved yet");
  assert.equal(verdict({ currentAmount: 200 }).insights[0].title, "Well behind schedule");
  assert.equal(verdict({ currentAmount: 500 }).insights[0].title, "Behind schedule");
  assert.equal(verdict({ currentAmount: 600 }).insights[0].title, "On schedule");
  assert.equal(verdict({ currentAmount: 900 }).insights[0].title, "Ahead of schedule");
  assert.equal(verdict({ status: "paused" }).standing, "attention");
  assert.equal(verdict({ startDate: "2026-06-25T00:00:00Z" }).insights[0].title, "Just getting started");
  // Six monthly saves fit between 2 July and 31 December.
  assert.equal(verdict({ currentAmount: 600 }).snapshot.requiredMonthly, 100);
  assert.equal(verdict({ currentAmount: 1200 }).standing, "completed");
});
