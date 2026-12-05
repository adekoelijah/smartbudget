// Rules for the sign-in page, kept apart from the markup so they can be tested.

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const normaliseEmail = (email) => email.trim().toLowerCase();

// No length rule for the password: the server decides, and a hint would only help someone guessing.
export const validateLogin = ({ email, password }) => {
  const errors = {};

  if (!email.trim()) errors.email = "Enter your email address.";
  else if (!EMAIL.test(email.trim())) errors.email = "Enter a full email address, such as name@example.com.";

  if (!password) errors.password = "Enter your password.";

  return errors;
};

// Only pages inside the app, so nothing can send a fresh sign-in to another site.
export const returnPath = (state) => {
  const from = state?.from;
  const path = from?.pathname ?? "";

  return /^\/app(\/|$)/.test(path) ? `${path}${from.search ?? ""}${from.hash ?? ""}` : "/app";
};

export const waitText = (seconds) => {
  if (!seconds) return "a few minutes";
  const count = Math.max(1, Math.ceil(seconds / 60));
  return count === 1 ? "1 minute" : `${count} minutes`;
};

export const describeFailure = ({ status, code, message, retryAfter } = {}) => {
  if (!status) return { text: "We could not reach SmartBudget. Check your connection and try again." };

  if (status === 429) {
    return { text: `Too many sign-in attempts. Try again in ${waitText(retryAfter)}.` };
  }

  if (status >= 500) return { text: "Sign-in is unavailable right now. Please try again shortly." };

  return { text: message || "Sign-in failed. Please try again.", unverified: code === "EMAIL_NOT_VERIFIED" };
};

const GOOGLE_ERRORS = {
  google_expired: "That Google sign-in expired. Please start again.",
  google_unverified: "Google has not verified that email address, so it cannot be used to sign in.",
  google_failed: "Google sign-in did not finish. Please try again.",
  account_disabled: "This account has been disabled. Contact support.",
};

// What brought the visitor here. Only known codes are shown, never text from the address bar.
export const arrivalNotice = (errorCode, sessionEnded) => {
  if (GOOGLE_ERRORS[errorCode]) return { tone: "error", text: GOOGLE_ERRORS[errorCode] };
  if (sessionEnded) return { tone: "info", text: "Your session ended. Sign in again to continue." };
  return null;
};
