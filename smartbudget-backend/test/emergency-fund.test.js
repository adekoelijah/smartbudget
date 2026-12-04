import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createUser, startTestServer } from "./support/server.js";

const PATH = "/api/savings/emergency-fund";
const plan = { monthlyEssentialExpenses: 100000, currentFund: 150000, targetMonths: 6, monthlyContribution: 50000 };

let server;
before(async () => (server = await startTestServer()));
after(async () => server?.stop());

const get = (token) => server.request("GET", PATH, { token });
const put = (token, body) => server.request("PUT", PATH, { token, body });

test("requires a signed-in user", async () => {
  assert.equal((await get()).status, 401);
});

test("a new user has no plan, and a saved plan is calculated", async () => {
  const { token } = await createUser();
  assert.equal((await get(token)).data.data, null);

  assert.equal((await put(token, plan)).status, 200);
  const { snapshot } = (await get(token)).data.data;

  assert.equal(snapshot.targetAmount, 600000);
  assert.equal(snapshot.remainingAmount, 450000);
  assert.equal(snapshot.progressPercentage, 25);
  assert.equal(snapshot.monthsCovered, 1.5);
  assert.equal(snapshot.remainingMonths, 9);
  assert.equal(snapshot.recommendedContribution, 75000);
  assert.equal(snapshot.health, "low");
});

test("saving again updates the same plan, and plans are private", async () => {
  const owner = await createUser();
  const other = await createUser();
  await put(owner.token, plan);
  await put(owner.token, { ...plan, currentFund: 600000, user: String(other.user._id) });

  const saved = (await get(owner.token)).data.data;
  assert.equal(saved.snapshot.isComplete, true);
  assert.equal(saved.snapshot.remainingMonths, 0);
  assert.equal((await get(other.token)).data.data, null);
});

test("without a contribution there is no completion estimate", async () => {
  const { token } = await createUser();
  const { snapshot } = (await put(token, { monthlyEssentialExpenses: 100000, currentFund: 20000 })).data.data;

  assert.equal(snapshot.remainingMonths, null);
  assert.equal(snapshot.projection, null);
  assert.equal(snapshot.status, "building");
});

test("invalid input returns 400 and stores nothing", async () => {
  const { token } = await createUser();

  for (const bad of [
    {},
    { ...plan, monthlyEssentialExpenses: 0 },
    { ...plan, currentFund: -1 },
    { ...plan, currentFund: "100" },
    { ...plan, monthlyContribution: 1.005 },
    { ...plan, targetMonths: 2 },
    { ...plan, targetMonths: 4.5 },
  ]) {
    assert.equal((await put(token, bad)).status, 400, JSON.stringify(bad));
  }

  assert.equal((await get(token)).data.data, null);
});
