import { getRecentSavedByGoal } from "../../services/goalPaceService.js";

export const getGoalPace = async (req, res) => {
  res.json({ success: true, data: await getRecentSavedByGoal(req.user._id) });
};
