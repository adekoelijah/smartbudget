import { ExternalLink } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import { makeMoney } from "../SavingsGoals/goalView";
import ForecastResult from "./ForecastResult";
import MilestoneList from "./MilestoneList";
import SavingsProjectionChart from "./SavingsProjectionChart";
import StatusBadge from "./StatusBadge";
import { defaultMonthly, forecastGoal, formatDay, parseAmount, projectionPoints } from "./forecast";
import { SLIDER_STEP, milestones, sliderMax, targetOutlook } from "./forecastDetails";

const describe = (result, outlook, money) => {
  switch (result.status) {
    case "complete":
      return "You have already saved the full target.";
    case "overdue":
      return "The target date has passed. Change it on the goals page to see what is needed each month.";
    case "no_pace":
      return "Enter a monthly amount to see when you would finish.";
    case "on_track":
      return `At this amount you finish by ${formatDay(result.finishDay)}, in time for your target date.`;
    default:
      return `Add ${money(result.shortfall)} more each month to finish by ${formatDay(result.targetDay)}. At this amount you would be ${money(Math.abs(outlook.difference))} short on that date.`;
  }
};

const Stat = ({ label, value, note }) => (
  <div className="min-w-0 rounded-2xl bg-slate-50 p-4">
    <dt className="text-xs font-medium text-slate-500">{label}</dt>
    <dd className="mt-1 break-words text-lg font-bold text-slate-950">{value}</dd>
    {note && <dd className="mt-0.5 text-xs text-slate-500">{note}</dd>}
  </div>
);

const QUICK_BUTTON =
  "min-h-10 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-blue-600";

// Remount (key by goal) to reset the amount when another goal is chosen.
const SavingsGoalForecast = ({ goal, today }) => {
  const [text, setText] = useState(() => String(defaultMonthly(goal, today) || ""));
  const parsed = text.trim() === "" ? 0 : parseAmount(text);
  const monthly = parsed ?? 0;
  const result = forecastGoal(goal, monthly, today);
  const outlook = targetOutlook(goal, monthly, today);
  const money = makeMoney(goal.currency);
  const isDone = result.status === "complete";
  const max = Math.max(sliderMax(result.required, goal.planAmount), Math.ceil(monthly / SLIDER_STEP) * SLIDER_STEP);

  return (
    <section aria-labelledby="forecast-goal" className="min-w-0 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="forecast-goal" className="break-words text-xl font-bold text-slate-950">
            {goal.name}
          </h2>
          <p className="mt-1 break-words text-sm text-slate-500">Target date {formatDay(result.targetDay)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={result.status} />
          <Link
            to={`/app/smart-save/goals/${goal.id}`}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-blue-700 hover:underline focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            Open goal
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <ForecastResult goal={goal} result={result} money={money} />

      {!isDone && (
        <div className="mt-6">
          <label htmlFor="forecast-monthly" className="text-sm font-semibold text-slate-800">
            What if you saved this much each month?
          </label>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-56">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-500" aria-hidden="true">
                {goal.currency === "NGN" ? "₦" : goal.currency}
              </span>
              <input
                id="forecast-monthly"
                inputMode="decimal"
                autoComplete="off"
                value={text}
                onChange={(event) => setText(event.target.value)}
                aria-invalid={parsed === null}
                aria-describedby="forecast-message"
                className={`min-h-11 w-full min-w-0 rounded-xl border border-slate-300 pr-3.5 text-base font-semibold text-slate-900 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100 aria-[invalid=true]:border-red-400 ${goal.currency === "NGN" ? "pl-8" : "pl-14"}`}
              />
            </div>
            {result.required !== null && (
              <button type="button" onClick={() => setText(String(result.required))} className={QUICK_BUTTON}>
                Needed: {money(result.required)}
              </button>
            )}
            {goal.planAmount > 0 && (
              <button type="button" onClick={() => setText(String(goal.planAmount))} className={QUICK_BUTTON}>
                Your plan: {money(goal.planAmount)}
              </button>
            )}
          </div>

          {parsed !== null && (
            <input
              type="range"
              aria-label="Adjust the monthly amount"
              min={0}
              max={max}
              step={SLIDER_STEP}
              value={Math.min(Math.round(monthly / SLIDER_STEP) * SLIDER_STEP, max)}
              onChange={(event) => setText(event.target.value)}
              className="mt-3 h-6 w-full accent-blue-600"
            />
          )}
        </div>
      )}

      <p id="forecast-message" role="status" className={`mt-3 text-sm leading-6 ${parsed === null ? "text-red-600" : "text-slate-600"}`}>
        {parsed === null ? "Enter an amount of zero or more, with at most 2 decimal places." : describe(result, outlook, money)}
      </p>

      <dl className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(12rem,1fr))] gap-3">
        <Stat label="Still to save" value={money(result.remaining)} />
        <Stat label="Months to finish" value={isDone ? "—" : result.months === null ? "—" : result.months} note={isDone ? undefined : "monthly deposits"} />
        <Stat label="Needed each month" value={result.required === null ? "—" : money(result.required)} note="to finish by the target date" />
        {!isDone && result.deposits > 0 && (
          <Stat
            label="Balance on the target date"
            value={money(outlook.projected)}
            note={outlook.isShort ? `${money(Math.abs(outlook.difference))} short of the target` : `${money(outlook.difference)} above the target`}
          />
        )}
      </dl>

      {!isDone && <MilestoneList items={milestones(goal, monthly, today)} money={money} />}

      {!isDone && (
        <div className="mt-6">
          <SavingsProjectionChart points={projectionPoints(goal, monthly, today)} target={goal.target} currency={goal.currency} />
          <details className="mt-3 text-xs leading-5 text-slate-500">
            <summary className="cursor-pointer font-semibold text-slate-700">How this is worked out</summary>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>The first deposit is today, then the same day each month.</li>
              <li>Needed each month = still to save ÷ deposits left until the target date, rounded up to the kobo.</li>
              <li>No interest, fees or withdrawals are included, so treat dates as estimates.</li>
              <li>SmartBudget does not move money. Record each deposit yourself on the goal.</li>
            </ul>
          </details>
        </div>
      )}
    </section>
  );
};

export default SavingsGoalForecast;
