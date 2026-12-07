import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createUser, startTestServer } from "./support/server.js";

const PATH = "/api/savings/challenges";
const day = (offset) => new Date(Date.now() + offset * 864e5).toISOString().slice(0, 10);
const challenge = (extra = {}) => ({
  name: "Rainy day",
  challengeType: "fixed_amount",
  target: { targetAmount: 50000 },
  frequency: { type: "weekly" },
  startDate: day(0),
  endDate: day(30),
  ...extra,
});

let server;
before(async () => (server = await startTestServer()));
after(async () => server?.stop());

const post = (token, path, body) => server.request("POST", PATH + path, { token, body });

// Every challenge is tied to a goal, so each user starts with one.
const goalFor = async (token) =>
  (await server.request("POST", "/api/savings/goals", { token, body: { name: "Car", targetAmount: 500000, targetDate: day(300) } })).data.data._id;

test("a client cannot choose status, source, rewards or template flags", async () => {
  const { token } = await createUser();
  const savingGoal = await goalFor(token);

  const res = await post(token, "", challenge({
    savingGoal,
    status: "completed",
    source: "admin",
    isTemplate: true,
    visibility: "public",
    participantCount: 5000,
    reward: { enabled: true, type: "cashback", value: 1000000, awarded: true },
  }));

  assert.equal(res.status, 201, JSON.stringify(res.data));
  const saved = res.data.data;
  assert.equal(saved.status, "draft");
  assert.equal(saved.source, "user");
  assert.equal(saved.isTemplate, false);
  assert.equal(saved.visibility, "private");
  assert.equal(saved.participantCount, 1);
  assert.equal(saved.reward.awarded, false);
  assert.equal(saved.reward.value, 0);

  const edit = await server.request("PATCH", `${PATH}/${saved._id}`, {
    token,
    body: { name: "Renamed", reward: { awarded: true, value: 999 } },
  });
  assert.equal(edit.status, 200, JSON.stringify(edit.data));
  assert.equal(edit.data.data.name, "Renamed");
  assert.equal(edit.data.data.reward.awarded, false);
});

test("percentage and incremental challenges can be created with their extra fields", async () => {
  const { token } = await createUser();
  const savingGoal = await goalFor(token);

  for (const [challengeType, target] of [
    ["percentage", { targetAmount: 1000, percentage: 10 }],
    ["incremental", { targetAmount: 1000, startingAmount: 100, incrementAmount: 50 }],
  ]) {
    const res = await post(token, "", challenge({ challengeType, target, savingGoal }));
    assert.equal(res.status, 201, JSON.stringify(res.data));
  }
});

test("a challenge whose end date has passed cannot be started", async () => {
  const { token } = await createUser();
  const savingGoal = await goalFor(token);
  const old = (await post(token, "", challenge({ savingGoal, startDate: day(-40), endDate: day(-2) }))).data.data;
  const current = (await post(token, "", challenge({ savingGoal, endDate: day(0) }))).data.data;

  const late = await post(token, `/${old._id}/activate`);
  assert.equal(late.status, 409, JSON.stringify(late.data));
  assert.equal(late.data.code, "CHALLENGE_ENDED");

  // The end date itself still counts.
  assert.equal((await post(token, `/${current._id}/activate`)).status, 200);
});
