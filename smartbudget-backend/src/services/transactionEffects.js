import { buildAnalytics } from "./analyticsService.js";
import { recalculateBudgets } from "./budgetSpendingService.js";
import { getIO } from "../socket/socket.js";

const emitDashboardUpdates = async (userId, data, actionType) => {
  const io = getIO();
  io.to(userId.toString()).emit("dashboard:event", { type: actionType, data });
  io.to(userId.toString()).emit("analyticsUpdated", await buildAnalytics(userId));
};

// The records are already saved by the time this runs, so a failure here must
// not turn the request into an error: clients would retry and duplicate them.
const afterTransactionWrite = async (userId, data, actionType) => {
  try {
    await recalculateBudgets(userId);
  } catch (error) {
    console.error("BUDGET_RECALCULATION_ERROR:", error);
  }

  try {
    await emitDashboardUpdates(userId, data, actionType);
  } catch (error) {
    console.error("DASHBOARD_EMIT_ERROR:", error.message);
  }
};

export default afterTransactionWrite;
