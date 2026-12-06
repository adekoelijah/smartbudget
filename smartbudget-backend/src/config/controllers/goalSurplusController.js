import { getMonthlySurplus } from "../../services/goalSurplusService.js";

export const getGoalSurplus = async (req, res) => {
  res.json({ success: true, data: await getMonthlySurplus(req.user._id) });
};
