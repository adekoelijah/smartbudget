import { CheckCircle2, Clock3 } from "lucide-react";

import { describeFinish, describeVsTarget } from "./forecastDetails";

// The headline answer: when the goal is reached at the chosen amount.
const ForecastResult = ({ goal, result, money }) => {
  const percent = goal.target > 0 ? Math.min(100, Math.floor((goal.saved / goal.target) * 100)) : 0;
  const isLate = result.status === "behind" || result.status === "overdue" || result.status === "no_pace";
  const Icon = isLate ? Clock3 : CheckCircle2;
  const vsTarget = result.status === "complete" ? null : describeVsTarget(result);

  return (
    <div className="mt-5 rounded-2xl bg-slate-950 p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-400">Projected finish</p>
          <p className="mt-1 break-words text-3xl font-bold tracking-tight text-white sm:text-4xl">{describeFinish(result)}</p>
          {vsTarget && (
            <p className={`mt-1 flex items-center gap-1.5 text-sm ${isLate ? "text-amber-300" : "text-emerald-300"}`}>
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              {vsTarget}
            </p>
          )}
        </div>
        <p className="text-right">
          <span className="block text-2xl font-bold text-blue-400">{percent}%</span>
          <span className="text-xs text-slate-400">
            {money(goal.saved)} of {money(goal.target)}
          </span>
        </p>
      </div>
      <div
        role="progressbar"
        aria-label={`${goal.name} saved so far`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="mt-4 h-2.5 overflow-hidden rounded-full bg-white/10"
      >
        <div className="h-full rounded-full bg-blue-500" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
};

export default ForecastResult;
