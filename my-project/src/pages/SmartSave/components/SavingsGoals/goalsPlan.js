// The overview's view of all open goals together. Only active goals in naira
// are planned against spare money, since amounts in other currencies cannot be
// added to it.

import { fromMinor, toMinor } from "../../../../utils/money";
import { analyzeGoal, freeAfterOthers, planHealth } from "./goalEngine";
import { combineStatus, paceFromNet, paceStatus } from "./goalProgress";

const toEngine = (goal) => ({ target: goal.targetAmount, saved: goal.currentAmount, targetDate: goal.targetDate });

// Balance against an even climb, made stricter by how fast the user saved lately.
// Without that figure the balance alone decides.
const schedule = (goal, analysis, recent, now) => {
  const byBalance = paceStatus(goal, now);
  if (!recent) return byBalance;

  const pace = paceFromNet(Math.round((recent.get(goal.id) ?? 0) * 100), goal.createdAt, now);
  return combineStatus(byBalance, pace, analysis.required);
};

// `recent` maps goal id to naira saved in the last three months, or is null when unknown.
export const buildPlan = (goals, surplus, today, recent = null, now = new Date()) => {
  const open = goals.filter((goal) => goal.status === "active" && goal.currency === "NGN");
  const needs = open.map((goal) => analyzeGoal(toEngine(goal), today).required ?? 0);
  const neededMinor = needs.reduce((sum, amount) => sum + toMinor(amount), 0);
  const average = surplus?.averageSurplus ?? null;

  // Each goal is judged on what is left after all the others.
  const rows = open.map((goal, index) => {
    const others = needs.filter((_, other) => other !== index);
    const analysis = analyzeGoal(toEngine(goal), today, freeAfterOthers(average, others));
    return { goal, analysis, pace: schedule(goal, analysis, recent, now) };
  });

  const needed = fromMinor(neededMinor);
  return { rows, needed, health: planHealth(needed, average), byId: new Map(rows.map((row) => [row.goal.id, row])) };
};
