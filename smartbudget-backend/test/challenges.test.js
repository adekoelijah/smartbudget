import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { createUser, startTestServer } from "./support/server.js";
import SavingContribution from "../src/models/SavingContribution.js";
import SavingsChallenge from "../src/models/SavingsChallenge.js";
import { applyContributionToChallenge } from "../src/services/savingsChallengeService.js";

let server;
before(async () => (server = await startTestServer()));
after(async () => server?.stop());

const makeChallenge = (user) =>
  SavingsChallenge.create({
    user,
    name: "Save 100",
    challengeType: "fixed_amount",
    source: "user",
    target: { targetAmount: 100 },
    frequency: { type: "weekly" },
    startDate: new Date(),
    endDate: new Date(Date.now() + 30 * 86_400_000),
    status: "active",
  });

const makeContribution = (user, amount, status = "completed") =>
  SavingContribution.create({ user, savingGoal: new mongoose.Types.ObjectId(), amount, status });

const apply = (args) =>
  mongoose.connection.transaction((session) => applyContributionToChallenge({ ...args, session }));

test("H-15: only an owned, completed contribution counts, once", async () => {
  const { user } = await createUser();
  const { user: other } = await createUser();
  const challenge = await makeChallenge(user._id);
  const second = await makeChallenge(user._id);
  const base = { userId: user._id, challengeId: challenge._id };
  const rejects = (args, code) => assert.rejects(apply({ ...base, ...args }), { code });

  await rejects({ contributionId: new mongoose.Types.ObjectId(), amount: 50 }, "CONTRIBUTION_NOT_FOUND");
  const foreign = await makeContribution(other._id, 50);
  await rejects({ contributionId: foreign._id }, "CONTRIBUTION_NOT_FOUND");
  const pending = await makeContribution(user._id, 50, "pending");
  await rejects({ contributionId: pending._id }, "CONTRIBUTION_NOT_COMPLETED");

  const real = await makeContribution(user._id, 10);
  await rejects({ contributionId: real._id, amount: 100 }, "CONTRIBUTION_AMOUNT_MISMATCH");

  const next = await makeContribution(user._id, 20);
  await apply({ ...base, contributionId: real._id });
  await apply({ ...base, contributionId: next._id });
  await apply({ ...base, contributionId: real._id }); // replay of an older one
  await rejects({ challengeId: second._id, contributionId: real._id }, "CONTRIBUTION_ALREADY_APPLIED");

  assert.equal((await SavingsChallenge.findById(challenge._id)).progress.contributedAmount, 30);
});
