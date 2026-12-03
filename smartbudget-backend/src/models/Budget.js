import mongoose from "mongoose";
import { isValidAmount } from "../utils/money.js";

const budgetSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true, trim: true },
    limit: {
      type: Number,
      required: true,
      default: 0,
      validate: {
        validator: (value) => isValidAmount(value, { allowZero: true }),
        message: "Budget limit must be zero or more with at most 2 decimal places",
      },
    },
    category: { type: String, required: true, default: "expense", trim: true },
    spent: { type: Number, default: 0 },
  },
  { timestamps: true }
);

budgetSchema.index({ user: 1, createdAt: -1 });

const Budget = mongoose.models.Budget || mongoose.model("Budget", budgetSchema);

export default Budget;
