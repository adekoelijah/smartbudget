// Pure rules for the Smart Save overview. Figures come from the same helpers as
// the goals and plans pages, so the pages cannot disagree.

import { formatSavingsCurrency } from "../../../../utils/smartSave/savingsFormatters";
import { findGoals, summarizeGoals, toGoal } from "../SavingsGoals/goalView";
import { nextStep } from "../SavingsInsights/insightView";
import { assessPlan, summarizePlans, toPlans } from "../SavingsPlan/planView";
import { planLink } from "../SavingsStrategies/strategyView";

const LIMIT = 4;
const NEEDS_ATTENTION = ["at_risk", "attention"];

const failure = (reason) => reason?.response?.data?.message || "This could not be loaded.";

// One section's next state. A section that fails keeps what it showed before.
export const settleSection = (previous, result) =>
  result.status === "fulfilled"
    ? { data: result.value, error: "" }
    : { data: previous?.data, error: failure(result.reason) };

// Sections not yet answered, so the page can fill in as each one arrives.
export const pendingSections = (keys) => Object.fromEntries(keys.map((key) => [key, { data: undefined, error: "", pending: true }]));

// `settled` holds one Promise.allSettled result per section.
export const mergeSections = (previous, keys, settled) =>
  Object.fromEntries(keys.map((key, index) => [key, settleSection(previous?.[key], settled[index])]));

export const summarizeOverview = (rawGoals, rawPlans, today) => {
  const goals = rawGoals.map(toGoal);
  // The headline covers naira only, because currencies cannot be added.
  const naira = goals.filter(({ currency }) => currency === "NGN");
  const totals = summarizeGoals(naira);
  const open = goals.filter(({ status }) => status === "active" || status === "paused");

  return {
    hasGoals: goals.length > 0,
    saved: totals.totalSaved,
    target: totals.totalTarget,
    percent: totals.totalTarget > 0 ? Math.floor(totals.overallProgress) : 0,
    otherCurrencies: goals.length - naira.length,
    openCount: open.length,
    // Soonest target date first.
    goals: findGoals(open, { sort: "date" }).slice(0, LIMIT),
    plannedMonthly: rawPlans ? summarizePlans(toPlans(rawPlans, rawGoals), today).monthly : null,
  };
};

const fromInsight = (result) => ({
  goalId: result.goal.id,
  name: result.goal.name,
  standing: result.standing,
  message: result.insights[0].message,
  step: nextStep(result),
});

const fromPlan = (plan, { kind, shortfall, required }) => ({
  goalId: plan.goal.id,
  name: plan.goal.name,
  standing: kind === "overdue" ? "at_risk" : "attention",
  message:
    kind === "overdue"
      ? "The target date has passed."
      : `${plan.name} is ${formatSavingsCurrency(shortfall, plan.currency)} a month short of finishing on time.`,
  step:
    kind === "overdue"
      ? { label: "View goals", to: "/app/smart-save/goals" }
      : { label: "Adjust plan", to: planLink(plan.goal.id, required) },
});

// Goals the insights flag, then goals whose active plan cannot finish in time,
// so this page never says all is well while the plans page shows a shortfall.
// Either source may be missing if it failed to load.
export const findAttention = ({ goals, plans, insights }, today) => {
  // The API lists goals most urgent first.
  const flagged = (insights?.goals ?? []).filter(({ standing }) => NEEDS_ATTENTION.includes(standing)).map(fromInsight);
  const seen = new Set(flagged.map(({ goalId }) => goalId));
  const lagging = toPlans(plans ?? [], goals)
    .filter((plan) => plan.status === "active" && plan.goal && !seen.has(plan.goal.id))
    .map((plan) => ({ plan, result: assessPlan(plan, today) }))
    .filter(({ result }) => result.kind === "short" || result.kind === "overdue")
    .map(({ plan, result }) => fromPlan(plan, result));

  return [...flagged, ...lagging];
};
