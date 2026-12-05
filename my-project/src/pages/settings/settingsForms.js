// Pure rules for the settings forms. The API checks the same things.

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const toProfileValues = (user) => ({
  firstName: user?.firstName ?? "",
  lastName: user?.lastName ?? "",
  email: user?.email ?? "",
  currentPassword: "",
});

export const changesEmail = (values, user) => values.email.trim().toLowerCase() !== (user?.email ?? "").toLowerCase();

// Only what changed is sent, so an untouched email never asks for a password.
export const parseProfileForm = (values, user) => {
  const errors = {};
  const payload = {};

  for (const [field, label] of [["firstName", "first name"], ["lastName", "last name"]]) {
    const value = values[field].trim();
    if (!value) errors[field] = `Enter your ${label}.`;
    else if (value !== (user?.[field] ?? "")) payload[field] = value;
  }

  if (changesEmail(values, user)) {
    const email = values.email.trim().toLowerCase();
    if (!EMAIL.test(email)) errors.email = "Enter a valid email address.";
    if (!values.currentPassword) errors.currentPassword = "Enter your password to change your email.";
    payload.email = email;
    payload.currentPassword = values.currentPassword;
  }

  // A cleared name is a change too, so Save stays available and can explain the problem.
  const isDirty = changesEmail(values, user) || ["firstName", "lastName"].some((field) => values[field].trim() !== (user?.[field] ?? ""));

  return { errors, payload, isValid: Object.keys(errors).length === 0, isDirty };
};

// Mirrors smartbudget-backend/src/utils/passwordValidator.js.
export const PASSWORD_RULES = Object.freeze([
  { label: "At least 8 characters", test: (value) => value.length >= 8 },
  { label: "An uppercase letter", test: (value) => /[A-Z]/.test(value) },
  { label: "A lowercase letter", test: (value) => /[a-z]/.test(value) },
  { label: "A number", test: (value) => /[0-9]/.test(value) },
  { label: "A symbol such as ! ? @ #", test: (value) => /[!@#$%^&*(),.?":{}|<>]/.test(value) },
]);

export const parsePasswordForm = ({ currentPassword, newPassword, confirmPassword }) => {
  const errors = {};

  if (!currentPassword) errors.currentPassword = "Enter your current password.";
  if (!PASSWORD_RULES.every((rule) => rule.test(newPassword))) errors.newPassword = "Meet every requirement below.";
  else if (newPassword === currentPassword) errors.newPassword = "Choose a password you are not using now.";
  if (confirmPassword !== newPassword) errors.confirmPassword = "The passwords do not match.";

  return { errors, isValid: Object.keys(errors).length === 0 };
};

export const initials = (user) =>
  [user?.firstName, user?.lastName].map((name) => name?.trim()?.[0] ?? "").join("").toUpperCase() || "?";

export const formatWhen = (value) => {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return "Unknown";

  return date.toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
};

export const timeZones = (current) => {
  const all = Intl.supportedValuesOf?.("timeZone") ?? ["Africa/Lagos", "Africa/Accra", "Europe/London", "America/New_York"];
  // Keep the saved value selectable even if this browser does not list it.
  return current && !all.includes(current) ? [current, ...all] : all;
};
