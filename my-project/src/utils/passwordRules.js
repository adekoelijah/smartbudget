// Mirrors smartbudget-backend/src/utils/passwordValidator.js, so every form asks for the same password.
export const MAX_PASSWORD = 128;

export const PASSWORD_RULES = Object.freeze([
  { label: "At least 8 characters", test: (value) => value.length >= 8 },
  { label: "An uppercase letter", test: (value) => /[A-Z]/.test(value) },
  { label: "A lowercase letter", test: (value) => /[a-z]/.test(value) },
  { label: "A number", test: (value) => /[0-9]/.test(value) },
  { label: "A symbol such as ! ? @ #", test: (value) => /[!@#$%^&*(),.?":{}|<>]/.test(value) },
]);

export const meetsPasswordRules = (value) => value.length <= MAX_PASSWORD && PASSWORD_RULES.every((rule) => rule.test(value));
