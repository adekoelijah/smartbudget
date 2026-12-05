import { AlertTriangle, CheckCircle2, OctagonAlert } from "lucide-react";

import { naira } from "../../../utils/naira";
import { dailyAllowance, headline } from "../budgetView";
import BudgetBar from "./BudgetBar";

const TONES = {
  safe: { icon: CheckCircle2, badge: "bg-emerald-400/10 text-emerald-300", bar: "bg-emerald-400" },
  warning: { icon: AlertTriangle, badge: "bg-amber-400/10 text-amber-300", bar: "bg-amber-400" },
  critical: { icon: OctagonAlert, badge: "bg-rose-400/10 text-rose-300", bar: "bg-rose-400" },
};

const BudgetSummary = ({ overview, pace }) => {
  const status = headline(overview);
  const { icon: Icon, badge, bar } = TONES[status.tone];
  const overall = overview.remaining < 0;

  return (
    <section aria-label={`Budget summary for ${pace.name}`} className="@container rounded-3xl bg-slate-950 p-6 shadow-lg shadow-slate-950/10 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-400">
            {overall ? "Spent beyond your budgets" : "Left to spend"} in {pace.name}
          </p>
          <p className="mt-1 break-words text-4xl font-extrabold tracking-tight tabular-nums text-white sm:text-5xl">
            {naira(Math.abs(overview.remaining))}
          </p>
        </div>
        <p className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-bold ${badge}`}>
          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
          {status.text}
        </p>
      </div>

      <div className="mt-5">
        <BudgetBar label="Share of all budgets spent" percent={overview.percent} today={pace.elapsed} tone={bar} track="bg-white/10" marker="bg-white" />
        <p className="mt-2 text-sm text-slate-400">
          {naira(overview.spent)} spent of {naira(overview.limit)}. The line marks today, day {pace.day} of {pace.days}.
        </p>
      </div>

      <dl className="mt-6 grid gap-3 @md:grid-cols-3">
        {[
          ["Days left, with today", pace.left],
          ["Available per day", naira(dailyAllowance(overview.remaining, pace.left))],
          ["Over individual limits", naira(overview.overAmount)],
        ].map(([label, value]) => (
          <div key={label} className="min-w-0 rounded-2xl bg-white/5 p-4 ring-1 ring-inset ring-white/10">
            <dt className="text-xs font-medium text-slate-400">{label}</dt>
            <dd className="mt-1 break-words text-xl font-bold tabular-nums text-white">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
};

export default BudgetSummary;
