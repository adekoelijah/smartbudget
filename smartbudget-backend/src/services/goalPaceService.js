// Net money saved on each goal over the last three months, so the goals page
// can judge how fast the user is really saving. Withdrawals count against it.

import mongoose from "mongoose";

import SavingContribution, { SIGNED_AMOUNT } from "../models/SavingContribution.js";
import { fromMinor } from "../utils/money.js";

export const PACE_MONTHS = 3;
const MONTH_MS = 30.4375 * 24 * 60 * 60 * 1000;

// Keep in step with PACE_MONTHS and MONTH_MS in the frontend's goalProgress.js.
export const getRecentSavedByGoal = async (userId, { now = new Date() } = {}) => {
  const rows = await SavingContribution.aggregate([
    {
      $match: {
        user: new mongoose.Types.ObjectId(String(userId)),
        status: "completed",
        reversedContribution: null,
        completedAt: { $gte: new Date(now.getTime() - PACE_MONTHS * MONTH_MS), $lte: now },
      },
    },
    // Summed in kobo so totals do not drift.
    { $group: { _id: "$savingGoal", minor: { $sum: { $round: [{ $multiply: [SIGNED_AMOUNT, 100] }, 0] } } } },
  ]);

  return rows.map(({ _id, minor }) => ({ goalId: String(_id), saved: fromMinor(minor) }));
};
