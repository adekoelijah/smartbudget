// Rules that keep savings challenges honest: they end when their date passes,
// they belong to one goal, and money counts towards them only through that goal.
// Nothing here moves money.

import SavingsChallenge from "../models/SavingsChallenge.js";
import SavingsGoal from "../models/SavingsGoal.js";
import { fromMinor, subtractMoney, toMinor } from "../utils/money.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const OPEN_GOAL_STATUSES = ["active", "paused"];

const fail = (message, statusCode, code) => Object.assign(new Error(message), { statusCode, code });

// End dates are whole calendar days stored at UTC midnight and are inclusive,
// the same rule activation uses. A challenge is over once that day has ended.
export const hasEnded = (challenge, now = new Date()) => challenge.endDate.getTime() + DAY_MS <= now.getTime();

// Nothing runs on a timer, so a challenge whose date has passed is closed the
// next time its owner looks. A challenge that reached its target has already
// completed, so everything closed here missed it.
export const expireOverdueChallenges = async (userId, { now = new Date(), session = null } = {}) => {
  const result = await SavingsChallenge.updateMany(
    {
      user: userId,
      isDeleted: false,
      status: { $in: ["draft", "active", "paused"] },
      endDate: { $lte: new Date(now.getTime() - DAY_MS) },
    },
    { $set: { status: "expired" } },
    session ? { session } : undefined
  );

  return result.modifiedCount;
};

// The goal a new challenge will fund. It must be the caller's, open, in the same
// currency, and still need at least the challenge's target, or the challenge
// could never be completed.
export const resolveLinkedGoal = async ({ userId, goalId, targetAmount, currency, session = null }) => {
  if (!goalId) throw fail("Choose the goal this challenge will save towards.", 400, "GOAL_REQUIRED");

  const goal = await SavingsGoal.findOne({ _id: goalId, user: userId, isDeleted: false }).session(session);
  if (!goal) throw fail("Saving goal not found", 404, "SAVING_GOAL_NOT_FOUND");
  if (!OPEN_GOAL_STATUSES.includes(goal.status)) throw fail(`You cannot save towards a ${goal.status} goal.`, 409, "GOAL_CLOSED");
  if (goal.currency !== currency) throw fail("The challenge must use the same currency as its goal.", 400, "CURRENCY_MISMATCH");

  const remaining = Math.max(toMinor(goal.targetAmount.toString()) - toMinor(goal.currentAmount?.toString() ?? 0), 0);
  if (toMinor(targetAmount) > remaining && !goal.allowExtraContributions) {
    throw fail(`This goal only needs ${fromMinor(remaining)} more, so the challenge target cannot be higher.`, 409, "TARGET_ABOVE_GOAL");
  }

  return goal._id;
};

// The open challenge a deposit on this goal on this day counts towards: the one that ends soonest.
export const findChallengeForDeposit = ({ userId, goalId, on, session = null }) =>
  SavingsChallenge.findOne({
    user: userId,
    savingGoal: goalId,
    isDeleted: false,
    status: "active",
    startDate: { $lte: on },
    endDate: { $gt: new Date(on.getTime() - DAY_MS) },
  })
    .sort({ endDate: 1 })
    .session(session);

// Takes an undone deposit back out of the challenge it counted towards. Returns
// false when that challenge has finished, which cannot be changed.
export const removeDepositFromChallenge = async ({ userId, challengeId, amount, session = null }) => {
  const challenge = await SavingsChallenge.findOne({ _id: challengeId, user: userId }).session(session);
  if (!challenge || !["active", "paused"].includes(challenge.status)) return false;

  const target = Number(challenge.target?.targetAmount) || 0;
  const contributed = Math.max(subtractMoney(Number(challenge.progress?.contributedAmount) || 0, amount), 0);
  const percentage = target > 0 ? Math.min(100, Math.round((contributed / target) * 10000) / 100) : 0;

  await SavingsChallenge.updateOne(
    { _id: challenge._id },
    {
      $set: {
        "progress.contributedAmount": contributed,
        "progress.remainingAmount": Math.max(subtractMoney(target, contributed), 0),
        "progress.percentage": percentage,
      },
      $inc: { contributionCount: -1, "progress.contributionCount": -1 },
    },
    { session }
  );

  return true;
};
