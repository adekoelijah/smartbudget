// Rules for creating an account, kept apart from the markup so they can be tested.
import { meetsPasswordRules } from "../../utils/passwordRules.js";
import { normaliseEmail } from "./loginForm.js";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// The same names the API accepts: letters in any language, spaces, hyphens, apostrophes and full stops.
const NAME = /^[\p{L}\p{M}][\p{L}\p{M}' .-]*$/u;

export const FIELDS = Object.freeze(["firstName", "lastName", "email", "password", "confirmPassword"]);

const tidy = (name) => name.trim().replace(/\s+/g, " ");

const nameError = (value, label) => {
  const name = tidy(value);
  if (!name) return `Enter your ${label}.`;
  if (name.length < 2 || name.length > 40) return `Your ${label} needs 2 to 40 characters.`;
  if (!NAME.test(name)) return `Use letters, spaces, hyphens and apostrophes in your ${label}.`;
  return undefined;
};

export const validateSignup = (values) => {
  const errors = {
    firstName: nameError(values.firstName, "first name"),
    lastName: nameError(values.lastName, "last name"),
    email: EMAIL.test(values.email.trim()) ? undefined : "Enter a full email address, such as name@example.com.",
    password: meetsPasswordRules(values.password) ? undefined : "Meet every requirement below.",
    confirmPassword: values.confirmPassword && values.confirmPassword === values.password ? undefined : "The passwords do not match.",
  };

  return Object.fromEntries(Object.entries(errors).filter(([, message]) => message));
};

export const toAccount = ({ firstName, lastName, email, password }) => ({
  firstName: tidy(firstName),
  lastName: tidy(lastName),
  email: normaliseEmail(email),
  password,
});

export const describeSignupFailure = ({ status, message, retryAfter } = {}) => {
  if (!status) return "We could not reach SmartBudget. Check your connection and try again.";
  if (status === 429) {
    const minutes = Math.max(1, Math.ceil((retryAfter ?? 60) / 60));
    return `Too many attempts. Try again in ${minutes === 1 ? "1 minute" : `${minutes} minutes`}.`;
  }
  if (status >= 500) return "Accounts cannot be created right now. Please try again shortly.";
  return message || "Your account could not be created. Check the details and try again.";
};
