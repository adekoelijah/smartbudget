// Rules for the create and edit plan form. The API checks the same things.

import { readAmount } from "../SavingsGoals/goalForm";
import { FREQUENCIES, WEEK_DAYS, goalsWithoutPlan, hasEditableSchedule, isOpen } from "./planView";

export const usesWeekDay = (frequency) => frequency === "weekly" || frequency === "biweekly";
export const usesMonthDay = (frequency) => frequency === "monthly" || frequency === "quarterly";

export const toFormValues = (plan) => ({
  goalId: plan?.goal?.id ?? "",
  name: plan?.name ?? "",
  amount: plan?.amount ? String(plan.amount) : "",
  frequency: FREQUENCIES.some(({ id }) => id === plan?.frequency) ? plan.frequency : "monthly",
  dayOfWeek: plan?.dayOfWeek ?? "monday",
  dayOfMonth: String(plan?.dayOfMonth ?? 1),
  description: plan?.description ?? "",
});

// `plan` is the plan being edited, or undefined for a new one.
export const parsePlanForm = (values, { plan, startNow = true } = {}) => {
  const errors = {};
  const schedule = !plan || hasEditableSchedule(plan);

  if (!plan && !values.goalId) errors.goalId = "Choose a goal.";

  const name = values.name.trim();
  if (name.length < 2) errors.name = "Enter a name of at least 2 characters.";

  const payload = { name, description: values.description.trim() };

  if (schedule) {
    const { frequency } = values;
    const amount = readAmount(values.amount);
    if (!amount) errors.amount = "Enter an amount above zero, with at most 2 decimal places.";

    const dayOfMonth = Number(values.dayOfMonth);
    if (usesMonthDay(frequency) && !(Number.isInteger(dayOfMonth) && dayOfMonth >= 1 && dayOfMonth <= 31)) {
      errors.dayOfMonth = "Enter a day from 1 to 31.";
    }
    if (usesWeekDay(frequency) && !WEEK_DAYS.includes(values.dayOfWeek)) errors.dayOfWeek = "Choose a day.";

    payload.contribution = {
      frequency,
      amount,
      dayOfWeek: usesWeekDay(frequency) ? values.dayOfWeek : null,
      dayOfMonth: usesMonthDay(frequency) ? dayOfMonth : null,
    };
  }

  if (!plan) {
    Object.assign(payload, { goal: values.goalId, planType: "fixed_amount", status: startNow ? "active" : "draft" });
    payload.contribution = { method: "manual", ...payload.contribution };
  }

  return { errors, isValid: Object.keys(errors).length === 0, payload };
};

// Another page can send a goal and a monthly amount here, as ?goal=…&amount=…, with an optional &day=….
// Returns the dialog to open, or null.
export const resolveHandoff = (params, { goals, plans }) => {
  const goalId = params.get("goal");
  const amount = readAmount(params.get("amount") ?? "");
  if (!goalId || !amount) return null;

  const day = Number(params.get("day"));
  const prefill = {
    amount: String(amount),
    frequency: "monthly",
    ...(Number.isInteger(day) && day >= 1 && day <= 31 ? { dayOfMonth: String(day) } : {}),
  };
  const plan = plans.find((item) => isOpen(item) && item.goal?.id === goalId);
  if (plan) return { type: "edit", plan, prefill };

  const goal = goalsWithoutPlan(goals, plans).find(({ id }) => id === goalId);
  return goal ? { type: "create", prefill: { goalId, name: `${goal.name} plan`, ...prefill } } : null;
};
