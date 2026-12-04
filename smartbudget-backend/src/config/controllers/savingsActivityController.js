import { ACTIVITY_VIEWS, getSavingsActivity } from "../../services/savingsActivityService.js";

const toInteger = (value, fallback, max) => {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? Math.min(number, max) : fallback;
};

export const listSavingsActivity = async (req, res, next) => {
  try {
    const view = req.query.view ?? "all";

    if (typeof view !== "string" || !Object.hasOwn(ACTIVITY_VIEWS, view)) {
      return res.status(400).json({
        success: false,
        message: `View must be one of: ${Object.keys(ACTIVITY_VIEWS).join(", ")}.`,
      });
    }

    const data = await getSavingsActivity({
      userId: req.user.id,
      view,
      page: toInteger(req.query.page, 1, 100000),
      limit: toInteger(req.query.limit, 20, 100),
    });

    return res.json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};
