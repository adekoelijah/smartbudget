import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createUser, startTestServer } from "./support/server.js";
import SavingsGoal from "../src/models/SavingsGoal.js";
import SavingSchedule from "../src/models/SavingSchedule.js";
import { createSavingSchedule } from "../src/services/savingScheduleService.js";
import { setPrimarySavingGoal } from "../src/services/savingGoalService.js";

let server;
before(async () => (server = await startTestServer()));
after(async () => server?.stop());

const makeGoal = (user, name, extra = {}) =>
  SavingsGoal.create({
    user,
    name,
    targetAmount: 1000,
    targetDate: new Date(Date.now() + 90 * 86_400_000),
    ...extra,
  });

test("M-06: notification settings are saved", async () => {
  const { token } = await createUser();
  const put = await server.request("PUT", "/api/notifications/preferences", {
    token,
    body: { financial: { billReminders: false } },
  });
  assert.equal(put.status, 200);
  const get = await server.request("GET", "/api/notifications/preferences", { token });
  assert.equal(get.data.settings.financial.billReminders, false);
  assert.equal(get.data.settings.financial.spendingAlerts, true);
});

test("M-18 and M-19: schedules populate their goal and ignore server fields", async () => {
  const { user } = await createUser();
  const goal = await makeGoal(user._id, "Laptop");
  await createSavingSchedule({
    userId: user._id,
    data: {
      savingGoal: goal._id,
      name: "Monthly",
      strategy: "fixed",
      amount: 50,
      currency: "NGN",
      frequency: "monthly",
      dayOfMonth: 1,
      startDate: new Date(Date.now() + 86_400_000),
      status: "completed",
      totalContributed: 999,
      pauseReason: "injected",
    },
  });
  const saved = await SavingSchedule.findOne({ user: user._id }).populate("savingGoal");
  assert.equal(saved.savingGoal.name, "Laptop");
  assert.notEqual(saved.status, "completed");
  assert.equal(saved.totalContributed, 0);
  assert.ok(!saved.pauseReason);
});

test("M-10: there is exactly one primary goal after switching", async () => {
  const { user } = await createUser();
  const first = await makeGoal(user._id, "First", { isPrimary: true });
  const second = await makeGoal(user._id, "Second");
  await setPrimarySavingGoal({ userId: user._id, goalId: second._id });
  const primary = await SavingsGoal.find({ user: user._id, isPrimary: true });
  assert.deepEqual(primary.map((goal) => goal.id), [second.id]);
  assert.equal((await SavingsGoal.findById(first._id)).isPrimary, false);
});

test("M-08: avatar upload says it is unavailable", async () => {
  const { token } = await createUser();
  const reply = await server.request("POST", "/api/users/avatar", { token, body: {} });
  assert.equal(reply.status, 501);
});
