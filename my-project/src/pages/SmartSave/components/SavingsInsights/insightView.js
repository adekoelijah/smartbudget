// Pure presentation rules for the savings insights page.

import { AlertTriangle, CheckCircle2, Clock3, TrendingUp } from "lucide-react";

// Keyed by the standing the API gives each goal.
export const STANDING_META = Object.freeze({
  at_risk: { label: "At risk", icon: AlertTriangle, badge: "bg-red-50 text-red-700", bar: "bg-red-500" },
  attention: { label: "Needs attention", icon: Clock3, badge: "bg-amber-50 text-amber-800", bar: "bg-amber-500" },
  on_track: { label: "On track", icon: TrendingUp, badge: "bg-emerald-50 text-emerald-700", bar: "bg-blue-600" },
  completed: { label: "Reached", icon: CheckCircle2, badge: "bg-emerald-50 text-emerald-700", bar: "bg-emerald-500" },
});

export const SEVERITY_TONE = Object.freeze({
  critical: { panel: "border-red-200 bg-red-50", dot: "bg-red-500" },
  warning: { panel: "border-amber-200 bg-amber-50", dot: "bg-amber-500" },
  info: { panel: "border-slate-200 bg-slate-50", dot: "bg-slate-400" },
  success: { panel: "border-emerald-200 bg-emerald-50", dot: "bg-emerald-500" },
});

export const VIEWS = Object.freeze([
  { id: "all", label: "All goals", standings: null },
  { id: "attention", label: "Needs attention", standings: ["at_risk", "attention"] },
  { id: "on-track", label: "On track", standings: ["on_track"] },
  { id: "reached", label: "Reached", standings: ["completed"] },
]);

export const readView = (params) => VIEWS.find(({ id }) => id === params.get("view")) ?? VIEWS[0];

export const inView = (goals, view) =>
  view.standings ? goals.filter(({ standing }) => view.standings.includes(standing)) : goals;

export const summarizeStandings = (goals) => {
  const count = (id) => inView(goals, VIEWS.find((view) => view.id === id)).length;
  const attention = count("attention");
  const onTrack = count("on-track");
  const reached = count("reached");

  let headline = "Your goals are on track";
  if (attention > 0) headline = attention === 1 ? "1 goal needs your attention" : `${attention} goals need your attention`;
  else if (reached === goals.length) headline = "You have reached every goal";

  return { attention, onTrack, reached, headline };
};

// The forecast only covers active goals; anything else is managed on the goals page.
export const nextStep = ({ goal, standing }) =>
  goal.status === "active" && standing !== "completed"
    ? { label: "Open forecast", to: `/app/smart-save/forecast?goal=${encodeURIComponent(goal.id)}` }
    : { label: "View goal", to: `/app/smart-save/goals?q=${encodeURIComponent(goal.name)}` };

// "2026-12-31" is a calendar day, so no time zone may shift it.
export const formatDay = (value) => {
  const date = new Date(`${value}T00:00:00Z`);
  if (!value || Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(date);
};

export const clampPercent = (value) => Math.min(100, Math.max(0, Number(value) || 0));
