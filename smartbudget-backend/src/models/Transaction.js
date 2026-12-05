import mongoose from "mongoose";
import { isValidAmount } from "../utils/money.js";

const transactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: {
      type: String,
      required: [true, "Enter a title."],
      trim: true,
      maxlength: [120, "Keep the title under 120 characters."],
    },
    amount: {
      type: Number,
      required: [true, "Enter an amount."],
      cast: "Enter a valid amount.",
      validate: {
        validator: (value) => isValidAmount(value),
        message: "Amount must be greater than zero with at most 2 decimal places",
      },
    },
    category: {
      type: String,
      required: [true, "Choose a category."],
      trim: true,
      maxlength: [60, "Keep the category under 60 characters."],
      default: "general",
    },
    type: { type: String, required: true, enum: ["expense", "income"], default: "expense" },
    date: { type: Date, required: [true, "Choose a date."], cast: "Enter a valid date.", default: Date.now },
    note: { type: String, trim: true, maxlength: [500, "Keep the note under 500 characters."], default: "" },
    // Set on rows imported from a bank statement, so a re-import adds nothing twice.
    importKey: { type: String, select: false },
  },
  { timestamps: true }
);

transactionSchema.index({ user: 1, date: -1 });
transactionSchema.index({ user: 1, createdAt: -1 });
transactionSchema.index({ user: 1, type: 1, date: -1 });
transactionSchema.index({ user: 1, importKey: 1 }, { unique: true, partialFilterExpression: { importKey: { $type: "string" } } });

const Transaction = mongoose.models.Transaction || mongoose.model("Transaction", transactionSchema);

export default Transaction;
