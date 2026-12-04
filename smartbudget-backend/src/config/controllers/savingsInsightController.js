// HTTP layer for savings insights. The calculations live in
// services/savingsInsightService.js. The user always comes from the session.

import { analyzeGoal, buildDashboardInsights, summarizeInsights } from "../../services/savingsInsightService.js";
import savingGoalService from "../../services/savingGoalService.js";
import { getContributionStatsByGoal } from "../../services/savingContributionService.js";
import { getUserTimezone } from "../../services/budgetSpendingService.js";

const MAX_PAGES = 10;

const badRequest = (message, code) => Object.assign(new Error(message), { statusCode: 400, code });

const readAsOfDate = (value) => {
  if (value === undefined || value === "") return new Date();
  const date = typeof value === "string" ? new Date(value) : new Date(NaN);
  if (Number.isNaN(date.getTime())) throw badRequest("Invalid asOfDate", "INVALID_DATE");
  return date;
};

const loadGoals = async (userId) => {
  const all = [];
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const { goals, pagination } = await savingGoalService.getSavingGoals({ userId, page, limit: 100 });
    all.push(...goals);
    if (!pagination.hasNextPage) break;
  }
  return all;
};

const loadDashboard = async (req) => {
  const userId = String(req.user._id);
  const asOfDate = readAsOfDate(req.query.asOfDate);
  const [goals, statsByGoal, timezone] = await Promise.all([
    loadGoals(userId),
    getContributionStatsByGoal(userId),
    getUserTimezone(userId),
  ]);
  return buildDashboardInsights({ goals, statsByGoal, asOfDate, timezone });
};

const handle = (message, load) => async (req, res) => {
  try {
    res.json({ success: true, message, data: await load(req) });
  } catch (error) {
    const status = error.statusCode ?? 500;
    if (status >= 500) console.error("Savings insights failed:", error);
    // Internal details are never sent for server errors.
    res.status(status).json({
      success: false,
      message: status >= 500 ? "Unable to retrieve saving insights" : error.message,
      code: status >= 500 ? "INTERNAL_SERVER_ERROR" : error.code,
    });
  }
};

export const getDashboardSavingInsights = handle("Saving insights retrieved successfully", loadDashboard);

export const getTopSavingInsight = handle("Top saving insight retrieved successfully", async (req) => {
  const { summary, insights } = await loadDashboard(req);
  return { insight: insights[0] ?? null, summary };
});

export const getSavingInsightSummary = handle("Saving insight summary retrieved successfully", async (req) => {
  const { summary, insights } = await loadDashboard(req);
  return { summary, insights: summarizeInsights(insights) };
});

export const getGoalSavingInsights = handle("Goal saving insights retrieved successfully", async (req) => {
  const userId = String(req.user._id);
  const asOfDate = readAsOfDate(req.query.asOfDate);
  // Throws 404 for a goal that is missing or belongs to someone else.
  const goal = await savingGoalService.getSavingGoal({ userId, goalId: req.params.goalId });
  const [statsByGoal, timezone] = await Promise.all([getContributionStatsByGoal(userId), getUserTimezone(userId)]);
  return analyzeGoal({ goal, stats: statsByGoal.get(String(goal._id)), asOfDate, timezone });
});
