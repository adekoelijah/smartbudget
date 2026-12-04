import mongoose from "mongoose";
import { isValidAmount } from "../utils/money.js";

const transactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true, trim: true },
    amount: {
      type: Number,
      required: true,
      validate: {
        validator: (value) => isValidAmount(value),
        message: "Amount must be greater than zero with at most 2 decimal places",
      },
    },
    category: { type: String, required: true, trim: true, default: "general" },
    type: { type: String, required: true, enum: ["expense", "income"], default: "expense" },
    date: { type: Date, default: Date.now },
    note: { type: String, trim: true, maxlength: 500, default: "" },
  },
  { timestamps: true }
);

transactionSchema.index({ user: 1, date: -1 });
transactionSchema.index({ user: 1, createdAt: -1 });
transactionSchema.index({ user: 1, type: 1, date: -1 });

const Transaction = mongoose.models.Transaction || mongoose.model("Transaction", transactionSchema);

export default Transaction;
