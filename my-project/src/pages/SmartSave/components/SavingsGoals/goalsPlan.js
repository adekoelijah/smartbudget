// The overview's view of all open goals together. Only active goals in naira
// are planned against spare money, since amounts in other currencies cannot be
// added to it.

import { fromMinor, toMinor } from "../../../../utils/money";
import { analyzeGoal, freeAfterOthers, planHealth } from "./goalEngine";
import { paceStatus } from "./goalProgress";

const toEngine = (goal) => ({ target: goal.targetAmount, saved: goal.currentAmount, targetDate: goal.targetDate });

export const buildPlan = (goals, surplus, today, now = new Date()) => {
  const open = goals.filter((goal) => goal.status === "active" && goal.currency === "NGN");
  const needs = open.map((goal) => analyzeGoal(toEngine(goal), today).required ?? 0);
  const neededMinor = needs.reduce((sum, amount) => sum + toMinor(amount), 0);
  const average = surplus?.averageSurplus ?? null;

  // Each goal is judged on what is left after all the others.
  const rows = open.map((goal, index) => {
    const others = needs.filter((_, other) => other !== index);
    return {
      goal,
      analysis: analyzeGoal(toEngine(goal), today, freeAfterOthers(average, others)),
      pace: paceStatus(goal, now),
    };
  });

  const needed = fromMinor(neededMinor);
  return { rows, needed, health: planHealth(needed, average), byId: new Map(rows.map((row) => [row.goal.id, row])) };
};
