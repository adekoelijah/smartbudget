// Rules for the forgot and reset password pages.
import { meetsPasswordRules } from "../../utils/passwordRules.js";
import { waitText } from "./loginForm.js";

export const validateNewPassword = ({ password, confirmPassword }) => {
  const errors = {};

  if (!meetsPasswordRules(password)) errors.password = "Meet every requirement below.";
  if (!confirmPassword || confirmPassword !== password) errors.confirmPassword = "The passwords do not match.";

  return errors;
};

export const describeResetFailure = ({ status, code, message, retryAfter } = {}) => {
  if (!status) return { text: "We could not reach SmartBudget. Check your connection and try again." };
  if (status === 429) return { text: `Too many attempts. Try again in ${waitText(retryAfter)}.` };
  if (status >= 500) return { text: "This is unavailable right now. Please try again shortly." };

  return { text: message || "That did not work. Please try again.", deadLink: code === "INVALID_LINK" };
};
