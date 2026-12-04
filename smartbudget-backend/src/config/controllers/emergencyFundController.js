import EmergencyFund from "../../models/EmergencyFund.js";
import { calculateEmergencyFundSnapshot } from "../../services/emergencyFundService.js";
import {
  EMERGENCY_FUND_DEFAULTS,
} from "../../constants/emergencyFundConstants.js";
import { isValidAmount } from "../../utils/money.js";

const AMOUNT_FIELDS = Object.freeze({
  monthlyEssentialExpenses: { label: "Monthly essential expenses", allowZero: false },
  currentFund: { label: "Current savings", allowZero: true },
  monthlyContribution: { label: "Monthly contribution", allowZero: true },
  monthlyIncome: { label: "Monthly income", allowZero: true },
});

// Only these fields are read from the request, so a caller cannot set `user`.
const readPlan = (body = {}) => {
  const plan = {};
  const errors = {};

  for (const [field, { label, allowZero }] of Object.entries(AMOUNT_FIELDS)) {
    const raw = body[field];
    const value = raw === undefined || raw === null || raw === "" ? 0 : raw;

    if (typeof value !== "number" || !isValidAmount(value, { allowZero })) {
      errors[field] = `${label} must be ${allowZero ? "zero or more" : "more than zero"}, with at most 2 decimal places`;
    }

    plan[field] = value;
  }

  const { minimumTargetMonths, maximumTargetMonths, targetMonths } = EMERGENCY_FUND_DEFAULTS;
  const months = body.targetMonths ?? targetMonths;

  if (!Number.isInteger(months) || months < minimumTargetMonths || months > maximumTargetMonths) {
    errors.targetMonths = `Target months must be a whole number from ${minimumTargetMonths} to ${maximumTargetMonths}`;
  }

  plan.targetMonths = months;

  return { plan, errors };
};

const present = (document) => {
  if (!document) return null;

  const { monthlyEssentialExpenses, currentFund, targetMonths, monthlyContribution, monthlyIncome, updatedAt } =
    document;
  const plan = { monthlyEssentialExpenses, currentFund, targetMonths, monthlyContribution, monthlyIncome };

  return { plan, snapshot: calculateEmergencyFundSnapshot(plan), updatedAt };
};

const fail = (res, error, action) => {
  console.error(`EMERGENCY_FUND_${action}_ERROR:`, error);

  return res.status(500).json({ success: false, message: "Unable to process your emergency fund." });
};

export const getEmergencyFund = async (req, res) => {
  try {
    const document = await EmergencyFund.findOne({ user: req.user._id });

    return res.json({ success: true, data: present(document) });
  } catch (error) {
    return fail(res, error, "GET");
  }
};

export const saveEmergencyFund = async (req, res) => {
  try {
    const { plan, errors } = readPlan(req.body);
    const [firstError] = Object.values(errors);

    if (firstError) {
      return res.status(400).json({ success: false, message: firstError, errors });
    }

    const document = await EmergencyFund.findOneAndUpdate(
      { user: req.user._id },
      { $set: plan },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );

    return res.json({ success: true, message: "Emergency fund saved.", data: present(document) });
  } catch (error) {
    return fail(res, error, "SAVE");
  }
};
