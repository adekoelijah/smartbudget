// Pure rules for the emergency fund page. All totals come from the API.

import { subtractMoney } from "../../../../utils/money";

export const TARGET_MONTH_OPTIONS = Object.freeze([3, 4, 5, 6, 9, 12]);

export const FIELDS = Object.freeze([
  {
    name: "monthlyEssentialExpenses",
    label: "Monthly essential expenses",
    hint: "Rent, food, transport, bills and other things you cannot skip.",
    required: true,
  },
  { name: "currentFund", label: "Saved for emergencies so far", hint: "Update this whenever your savings change." },
  { name: "monthlyContribution", label: "You add each month", hint: "Used to estimate when you will reach your target." },
  { name: "monthlyIncome", label: "Monthly income (optional)", hint: "Used to work out your saving rate." },
]);

export const HEALTH_STYLES = Object.freeze({
  critical: { badge: "bg-red-500/15 text-red-200", ring: "stroke-red-400" },
  low: { badge: "bg-orange-500/15 text-orange-200", ring: "stroke-orange-400" },
  fair: { badge: "bg-amber-500/15 text-amber-200", ring: "stroke-amber-400" },
  healthy: { badge: "bg-emerald-500/15 text-emerald-200", ring: "stroke-emerald-400" },
  strong: { badge: "bg-emerald-500/15 text-emerald-200", ring: "stroke-emerald-400" },
});

export const toFormValues = (plan) => ({
  ...Object.fromEntries(FIELDS.map(({ name }) => [name, plan?.[name] ? String(plan[name]) : ""])),
  targetMonths: plan?.targetMonths ?? 6,
});

// Mirrors the checks in smartbudget-backend's emergencyFundController.
export const parseForm = (values) => {
  const plan = { targetMonths: Number(values.targetMonths) };
  const errors = {};

  for (const { name, required } of FIELDS) {
    const text = String(values[name] ?? "").replace(/,/g, "").trim();

    if (text && !/^\d+(\.\d{1,2})?$/.test(text)) {
      errors[name] = "Enter an amount of zero or more, with at most 2 decimal places.";
    } else if (required && !(Number(text) > 0)) {
      errors[name] = "Enter an amount greater than zero.";
    }

    plan[name] = Number(text || 0);
  }

  return { plan, errors, isValid: Object.keys(errors).length === 0 };
};

export const describeTimeToTarget = (months) => {
  if (months === 0) return "Reached";
  if (months === null || months === undefined) return "Add a monthly amount";
  if (months > 600) return "More than 50 years";

  return months === 1 ? "1 month" : `${months} months`;
};

// Next steps, most useful first. `money` formats an amount for display.
export const getNextSteps = ({ plan, snapshot }, money) => {
  if (snapshot.isComplete) {
    return [
      "Keep this money separate and easy to reach, and use it only for real emergencies.",
      "Review your essential expenses when your rent or bills change, so the target stays right.",
    ];
  }

  const steps = [];
  const toOneMonth = subtractMoney(plan.monthlyEssentialExpenses, plan.currentFund);

  if (toOneMonth > 0) {
    steps.push(`First milestone: save ${money(toOneMonth)} more to cover one full month.`);
  }

  if (plan.monthlyContribution < snapshot.recommendedContribution) {
    steps.push(
      `Putting aside ${money(snapshot.recommendedContribution)} a month would reach your target in about ${snapshot.targetMonths} months.`
    );
  } else {
    steps.push("Your monthly amount is on pace. Automate it on payday so it happens every month.");
  }

  steps.push("Send windfalls such as bonuses or gifts to this fund to get there sooner.");

  return steps;
};
