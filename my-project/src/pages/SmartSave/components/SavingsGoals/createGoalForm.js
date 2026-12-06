// Rules for the create-goal page. The API checks the same things.

import { deadlineForMonths } from "./goalEngine";
import { readAmount } from "./goalForm";

export const MIN_MONTHS = 1;
export const MAX_MONTHS = 60;

export const newCreateValues = () => ({ name: "", target: "", saved: "", months: 12, priority: "medium", category: "personal" });

// Keeps typed money tidy as it is entered: digits, grouped in threes, up to 2 decimals.
export const formatTyped = (text) => {
  const cleaned = String(text).replace(/[^\d.]/g, "");
  const [whole, ...rest] = cleaned.split(".");
  const grouped = whole.replace(/^0+(?=\d)/, "").replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return rest.length ? `${grouped}.${rest.join("").slice(0, 2)}` : grouped;
};

// The goal as the engine reads it, or null while the amounts cannot be judged yet.
export const previewGoal = (values, today) => {
  const target = readAmount(values.target.replace(/,/g, ""));
  const saved = values.saved.trim() ? readAmount(values.saved) : 0;
  if (!target || saved === null || saved >= target) return null;

  return { target, saved, targetDate: deadlineForMonths(today, Number(values.months)) };
};

export const parseCreateForm = (values, today) => {
  const errors = {};
  const name = values.name.trim();
  if (name.length < 2) errors.name = "Enter a name of at least 2 characters.";

  const target = readAmount(values.target);
  if (!target) errors.target = "Enter an amount above zero, with at most 2 decimal places.";

  const saved = values.saved.trim() ? readAmount(values.saved) : 0;
  if (saved === null) errors.saved = "Enter an amount of zero or more, or leave it empty.";
  else if (target && saved >= target) errors.saved = "Already saved must be less than the target. A goal that is full needs no plan.";

  const months = Number(values.months);
  if (!Number.isInteger(months) || months < MIN_MONTHS || months > MAX_MONTHS) {
    errors.months = `Choose between ${MIN_MONTHS} and ${MAX_MONTHS} months.`;
  }

  const isValid = Object.keys(errors).length === 0;

  return {
    errors,
    isValid,
    saved: saved ?? 0,
    payload: isValid
      ? {
          name,
          targetAmount: target,
          targetDate: deadlineForMonths(today, months),
          category: values.category,
          priority: values.priority,
          currency: "NGN",
          contributionFrequency: "monthly",
        }
      : null,
  };
};
