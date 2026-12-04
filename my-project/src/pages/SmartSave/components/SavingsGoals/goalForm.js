// Rules for the create and edit goal form. The API checks the same things.

const MAX_AMOUNT = 1e12;

export const toDateInput = (date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, "0"))
    .join("-");

// The earliest target date the API accepts.
export const tomorrow = (now = new Date()) =>
  toDateInput(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));

export const toFormValues = (goal) => ({
  name: goal?.name ?? "",
  targetAmount: goal ? String(goal.targetAmount) : "",
  targetDate: goal?.targetDate ? String(goal.targetDate).slice(0, 10) : "",
  category: goal?.category ?? "personal",
  priority: goal?.priority ?? "medium",
  plannedAmount: goal?.plannedAmount ? String(goal.plannedAmount) : "",
  description: goal?.description ?? "",
});

export const readAmount = (value) => {
  const text = String(value ?? "").replace(/,/g, "").trim();
  return /^\d+(\.\d{1,2})?$/.test(text) && Number(text) <= MAX_AMOUNT ? Number(text) : null;
};

// `goal` is the goal being edited, or undefined for a new one. Editing sends
// only what changed, so an overdue goal can still be renamed.
export const parseGoalForm = (values, goal, now = new Date()) => {
  const errors = {};
  const original = toFormValues(goal);
  const changed = (name) => !goal || values[name] !== original[name];

  const name = values.name.trim();
  if (name.length < 2) errors.name = "Enter a name of at least 2 characters.";

  const targetAmount = readAmount(values.targetAmount);
  if (!targetAmount) errors.targetAmount = "Enter an amount above zero, with at most 2 decimal places.";

  if (!values.targetDate) errors.targetDate = "Choose a target date.";
  else if (changed("targetDate") && values.targetDate < tomorrow(now)) {
    errors.targetDate = "Choose a date after today.";
  }

  const plannedAmount = values.plannedAmount.trim() ? readAmount(values.plannedAmount) : 0;
  if (plannedAmount === null) errors.plannedAmount = "Enter an amount of zero or more, or leave it empty.";

  const fields = {
    name: ["name", name],
    targetAmount: ["targetAmount", targetAmount],
    targetDate: ["targetDate", values.targetDate],
    category: ["category", values.category],
    priority: ["priority", values.priority],
    plannedAmount: ["plannedContributionAmount", plannedAmount],
    description: ["description", values.description.trim()],
  };

  const payload = Object.fromEntries(
    Object.entries(fields)
      .filter(([field]) => changed(field))
      .map(([, entry]) => entry)
  );

  if (!goal) {
    payload.currency = "NGN";
    payload.contributionFrequency = "monthly";
  }

  return { errors, isValid: Object.keys(errors).length === 0, payload };
};
