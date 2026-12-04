import mongoose from "mongoose";

/*
 * One emergency fund plan per user. Only what the user enters is stored; the
 * target, coverage and health are calculated from it on every read.
 */
const amount = { type: Number, min: 0, default: 0 };

const emergencyFundSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    monthlyEssentialExpenses: { type: Number, min: 0.01, required: true },
    currentFund: amount,
    targetMonths: { type: Number, min: 3, max: 12, default: 6 },
    monthlyContribution: amount,
    monthlyIncome: amount,
  },
  { timestamps: true }
);

export default mongoose.models.EmergencyFund || mongoose.model("EmergencyFund", emergencyFundSchema);
