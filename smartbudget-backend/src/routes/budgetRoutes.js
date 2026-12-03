import express from "express";
import protect from "../middleware/authMiddleware.js";
import asyncHandler from "../utils/asyncHandler.js";
import { recalculateBudgets } from "../services/budgetSpendingService.js";
import {
  getBudgets,
  createBudget,
  updateBudget,
  deleteBudget,
} from "../config/controllers/budgetController.js";

const router = express.Router();

router.use(protect);

router.route("/").get(asyncHandler(getBudgets)).post(asyncHandler(createBudget));
router.route("/:id").put(asyncHandler(updateBudget)).delete(asyncHandler(deleteBudget));


const recalculate = asyncHandler(async (req, res) => {
  const budgets = await recalculateBudgets(req.user._id);
  res.json({ success: true, message: "Budgets recalculated", budgets });
});

router.post("/sync", recalculate);
router.post("/recalculate", recalculate);

export default router;
