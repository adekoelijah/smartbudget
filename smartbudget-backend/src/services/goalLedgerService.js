// Money the user says they set aside for a goal, or took back out. Nothing here
// moves money. Entries are never edited or deleted: a mistake is reversed, and
// the goal's saved amount changes in the same transaction as the entry.

import mongoose from "mongoose";

import SavingContribution from "../models/SavingContribution.js";
import SavingsGoal from "../models/SavingsGoal.js";
import { addMoney, isValidAmount, subtractMoney } from "../utils/money.js";
import { safeTimezone } from "../utils/period.js";
import { getUserTimezone } from "./budgetSpendingService.js";
import { findChallengeForDeposit, removeDepositFromChallenge } from "./challengeLifecycleService.js";
import { applyContributionToChallenge } from "./savingsChallengeService.js";

export const ENTRY_TYPES = Object.freeze(["deposit", "withdrawal"]);

const OPEN_STATUSES = ["active", "paused"];
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const EARLIEST_DATE = "2000-01-01";

const fail = (message, statusCode, code) => Object.assign(new Error(message), { statusCode, code });
const naira = (value) => `₦${value.toLocaleString("en-NG", { maximumFractionDigits: 2 })}`;
const savedOn = (goal) => Number(goal.currentAmount?.toString() ?? 0);

export const presentEntry = (entry) => ({
  id: String(entry._id),
  type: entry.type ?? "deposit",
  amount: entry.amount,
  currency: entry.currency,
  status: entry.status,
  source: entry.source,
  note: entry.note ?? "",
  occurredAt: entry.completedAt ?? entry.requestedAt,
  reversedAt: entry.reversedAt ?? null,
});

const findGoal = async (userId, goalId, session = null) => {
  const goal = mongoose.isValidObjectId(goalId)
    ? await SavingsGoal.findOne({ _id: goalId, user: userId, isDeleted: false }).session(session)
    : null;

  if (!goal) throw fail("Saving goal not found", 404, "SAVING_GOAL_NOT_FOUND");
  return goal;
};

// A chosen day is stored as UTC midnight, the app's convention for a calendar
// date. Today keeps the time, so entries made today stay in order.
const readDate = (value, timezone, now = new Date()) => {
  if (value === undefined || value === null || value === "") return now;

  const date = typeof value === "string" && DATE_ONLY.test(value) ? new Date(`${value}T00:00:00Z`) : null;
  if (!date || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value || value < EARLIEST_DATE) {
    throw fail("Enter a real date.", 400, "INVALID_DATE");
  }

  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: safeTimezone(timezone), year: "numeric", month: "2-digit", day: "2-digit",
  }).format(now);
  if (value > today) throw fail("The date cannot be in the future.", 400, "FUTURE_DATE");

  return value === today ? now : date;
};

const readEntry = ({ type, amount, note = "", idempotencyKey }) => {
  if (!ENTRY_TYPES.includes(type)) throw fail("Choose whether you are adding or withdrawing money.", 400, "INVALID_ENTRY_TYPE");
  if (typeof amount !== "number" || !isValidAmount(amount)) {
    throw fail("Enter an amount above zero, with at most 2 decimal places.", 400, "INVALID_AMOUNT");
  }
  if (typeof note !== "string" || note.trim().length > 500) {
    throw fail("Keep the note under 500 characters.", 400, "INVALID_NOTE");
  }
  if (typeof idempotencyKey !== "string" || idempotencyKey.length < 8 || idempotencyKey.length > 150) {
    throw fail("This request is missing its safety key. Reload the page and try again.", 400, "IDEMPOTENCY_KEY_REQUIRED");
  }

  return { type, amount, note: note.trim(), idempotencyKey };
};

// A repeated request returns the entry it already made.
const replay = async (userId, goalId, entry, session = null) => {
  const existing = await SavingContribution.findOne({ user: userId, idempotencyKey: entry.idempotencyKey }).session(session);
  if (!existing) return null;

  const same = String(existing.savingGoal) === String(goalId) && existing.type === entry.type && existing.amount === entry.amount;
  if (!same) throw fail("This request was already used for a different entry.", 409, "IDEMPOTENCY_KEY_REUSED");

  return existing;
};

const inTransaction = async (work) => {
  const session = await mongoose.startSession();
  try {
    return await session.withTransaction(() => work(session));
  } finally {
    await session.endSession();
  }
};

const applyToGoal = async (goal, userId, change, session) => {
  const saved = addMoney(savedOn(goal), change);
  goal.currentAmount = mongoose.Types.Decimal128.fromString(saved.toFixed(2));

  // A goal that no longer holds its target is being saved for again.
  if (goal.status === "completed" && saved < Number(goal.targetAmount.toString())) {
    goal.status = "active";
    goal.completedAt = null;
  }

  const latest = await SavingContribution.findOne({ user: userId, savingGoal: goal._id, status: "completed", type: { $ne: "withdrawal" } })
    .sort({ completedAt: -1 })
    .session(session);
  goal.lastContributionAt = latest?.completedAt ?? null;
  goal.updatedBy = userId;
  await goal.save({ session });
};

// Deposits on a goal count towards the open challenge linked to it. Withdrawals
// never reduce a challenge, so it measures what was set aside, not the balance.
const countTowardChallenge = async ({ userId, goal, entry, session }) => {
  const on = entry.completedAt ?? new Date();
  const challenge = await findChallengeForDeposit({ userId, goalId: goal._id, on, session });
  if (!challenge) return;

  const left = Math.max(subtractMoney(Number(challenge.target?.targetAmount) || 0, Number(challenge.progress?.contributedAmount) || 0), 0);
  if (!challenge.allowOverContribution && entry.amount > left) return;

  await applyContributionToChallenge({ userId, challengeId: challenge._id, contributionId: entry._id, amount: entry.amount, contributionDate: on, session });
};

export const recordEntry = async ({ userId, goalId, input }) => {
  const entry = readEntry(input);
  const completedAt = readDate(input.date, await getUserTimezone(userId));

  try {
    return await inTransaction(async (session) => {
      const goal = await findGoal(userId, goalId, session);
      const existing = await replay(userId, goal._id, entry, session);
      if (existing) return { entry: existing, created: false };

      if (goal.currency !== "NGN") throw fail("Money can only be recorded on naira goals.", 400, "CURRENCY_NOT_SUPPORTED");

      const saved = savedOn(goal);
      if (entry.type === "withdrawal") {
        if (entry.amount > saved) throw fail(`This goal only holds ${naira(saved)}.`, 409, "INSUFFICIENT_SAVINGS");
      } else {
        if (!OPEN_STATUSES.includes(goal.status)) {
          throw fail(`You cannot add money to a ${goal.status} goal.`, 409, "GOAL_CLOSED");
        }
        const remaining = Math.max(subtractMoney(goal.targetAmount.toString(), saved), 0);
        if (!goal.allowExtraContributions && entry.amount > remaining) {
          throw fail(`Only ${naira(remaining)} is left to reach this goal.`, 409, "EXCEEDS_TARGET");
        }
      }

      const [created] = await SavingContribution.create(
        [{ ...entry, user: userId, savingGoal: goal._id, currency: "NGN", source: "manual", status: "completed", completedAt, createdBy: userId }],
        { session }
      );
      await applyToGoal(goal, userId, entry.type === "withdrawal" ? -entry.amount : entry.amount, session);
      // Same transaction: a deposit counts towards its challenge or it is not recorded at all.
      if (entry.type === "deposit") await countTowardChallenge({ userId, goal, entry: created, session });

      return { entry: created, created: true };
    });
  } catch (error) {
    // Two copies of one request arrived together and the other one won.
    if (error?.code !== 11000) throw error;
    const existing = await replay(userId, goalId, entry);
    if (!existing) throw error;
    return { entry: existing, created: false };
  }
};

export const reverseEntry = async ({ userId, goalId, entryId }) =>
  inTransaction(async (session) => {
    const goal = await findGoal(userId, goalId, session);
    const entry = mongoose.isValidObjectId(entryId)
      ? await SavingContribution.findOne({ _id: entryId, user: userId, savingGoal: goal._id }).session(session)
      : null;

    if (!entry) throw fail("Entry not found", 404, "ENTRY_NOT_FOUND");
    if (entry.status !== "completed") throw fail("This entry has already been undone or never completed.", 409, "ENTRY_NOT_REVERSIBLE");
    if (entry.appliedChallenge) {
      // Taking the money back out of an open challenge is fine; a finished one is a record.
      const removed = await removeDepositFromChallenge({ userId, challengeId: entry.appliedChallenge, amount: entry.amount, session });
      if (!removed) throw fail("This entry counts towards a finished challenge and cannot be undone.", 409, "ENTRY_IN_CHALLENGE");
      entry.appliedChallenge = null;
    }

    const isWithdrawal = entry.type === "withdrawal";
    if (!isWithdrawal && entry.amount > savedOn(goal)) {
      throw fail("Some of this money has since been withdrawn. Undo the withdrawal first.", 409, "INSUFFICIENT_SAVINGS");
    }

    entry.status = "reversed";
    entry.reversedAt = new Date();
    entry.reversalReason = "Undone by you";
    entry.completedAt ??= entry.requestedAt;
    entry.updatedBy = userId;
    await entry.save({ session });
    await applyToGoal(goal, userId, isWithdrawal ? entry.amount : -entry.amount, session);

    return entry;
  });

export const listEntries = async ({ userId, goalId, page, limit }) => {
  const goal = await findGoal(userId, goalId);
  // `reversedContribution` marks old duplicate records of a reversal.
  const query = { user: userId, savingGoal: goal._id, reversedContribution: null };

  const [entries, total] = await Promise.all([
    SavingContribution.find(query).sort({ completedAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    SavingContribution.countDocuments(query),
  ]);

  return { entries, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
};

// How often and how recently money was added to each goal, for insights.
export const getContributionStatsByGoal = async (userId) => {
  const rows = await SavingContribution.aggregate([
    {
      $match: {
        user: new mongoose.Types.ObjectId(String(userId)),
        status: "completed",
        type: { $ne: "withdrawal" },
        reversedContribution: null,
      },
    },
    { $group: { _id: "$savingGoal", count: { $sum: 1 }, lastCompletedAt: { $max: "$completedAt" } } },
  ]);

  return new Map(rows.map(({ _id, ...stats }) => [String(_id), stats]));
};
