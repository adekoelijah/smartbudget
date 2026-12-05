// One feed of savings money movement: contributions, plus scheduled saves that
// have not produced one (a successful execution is represented by its
// contribution).

import mongoose from "mongoose";

import SavingContribution, { SIGNED_AMOUNT } from "../models/SavingContribution.js";
import SavingExecution from "../models/SavingExecution.js";
import SavingsGoal from "../models/SavingsGoal.js";
import { fromMinor, sumMoney } from "../utils/money.js";
import { monthKey, monthSearchRange } from "../utils/period.js";
import { getUserTimezone } from "./budgetSpendingService.js";

export const ACTIVITY_VIEWS = Object.freeze({
  all: null,
  completed: ["completed"],
  pending: ["pending", "processing"],
  unsuccessful: ["failed", "cancelled", "reversed"],
});

const contributionStages = (user) => [
  // A reversal also writes a ledger entry; the original already shows it.
  { $match: { user, reversedContribution: null } },
  {
    $project: {
      kind: { $literal: "contribution" },
      status: 1,
      type: { $ifNull: ["$type", "deposit"] },
      amount: 1,
      currency: 1,
      savingGoal: 1,
      source: "$source",
      note: { $ifNull: ["$failureReason", { $ifNull: ["$reversalReason", "$description"] }] },
      occurredAt: {
        $ifNull: [
          "$reversedAt",
          { $ifNull: ["$completedAt", { $ifNull: ["$failedAt", { $ifNull: ["$cancelledAt", "$requestedAt"] }] }] },
        ],
      },
    },
  },
];

const executionStages = (user) => [
  { $match: { user, status: { $ne: "successful" } } },
  {
    $project: {
      kind: { $literal: "scheduled" },
      status: 1,
      amount: 1,
      currency: 1,
      savingGoal: 1,
      source: "$executionType",
      note: "$failureMessage",
      occurredAt: { $ifNull: ["$cancelledAt", { $ifNull: ["$completedAt", "$scheduledFor"] }] },
    },
  },
];

const getTotals = async (user) => {
  const timezone = await getUserTimezone(user);
  const currentMonth = monthKey(new Date(), timezone);
  const completed = { user, status: "completed", reversedContribution: null };

  const [[allTime], recent, pendingContributions, pendingExecutions] = await Promise.all([
    SavingContribution.aggregate([
      { $match: completed },
      // Summed in kobo so totals do not drift.
      { $group: { _id: null, minor: { $sum: { $round: [{ $multiply: [SIGNED_AMOUNT, 100] }, 0] } } } },
    ]),
    SavingContribution.find({ ...completed, completedAt: monthSearchRange(currentMonth) })
      .select("type amount completedAt")
      .lean(),
    SavingContribution.countDocuments({ user, status: "pending" }),
    SavingExecution.countDocuments({ user, status: { $in: ACTIVITY_VIEWS.pending } }),
  ]);

  return {
    savedAllTime: fromMinor(allTime?.minor ?? 0),
    savedThisMonth: sumMoney(
      recent.filter((item) => monthKey(item.completedAt, timezone) === currentMonth),
      (item) => (item.type === "withdrawal" ? -item.amount : item.amount)
    ),
    pendingCount: pendingContributions + pendingExecutions,
  };
};

export const getSavingsActivity = async ({ userId, view = "all", page = 1, limit = 20 }) => {
  const user = new mongoose.Types.ObjectId(String(userId));
  const statuses = ACTIVITY_VIEWS[view];

  const [[result], totals] = await Promise.all([
    SavingContribution.aggregate([
      ...contributionStages(user),
      { $unionWith: { coll: SavingExecution.collection.name, pipeline: executionStages(user) } },
      ...(statuses ? [{ $match: { status: { $in: statuses } } }] : []),
      {
        $facet: {
          items: [
            { $sort: { occurredAt: -1, _id: -1 } },
            { $skip: (page - 1) * limit },
            { $limit: limit },
            {
              $lookup: {
                from: SavingsGoal.collection.name,
                localField: "savingGoal",
                foreignField: "_id",
                pipeline: [{ $match: { user } }, { $project: { name: 1 } }],
                as: "goal",
              },
            },
          ],
          count: [{ $count: "total" }],
        },
      },
    ]),
    getTotals(user),
  ]);

  const total = result.count[0]?.total ?? 0;

  return {
    items: result.items.map(({ _id, goal, savingGoal: _savingGoal, note, ...item }) => ({
      ...item,
      id: String(_id),
      note: note || "",
      goal: goal[0] ? { id: String(goal[0]._id), name: goal[0].name } : null,
    })),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    totals,
  };
};
