import { useState } from "react";

import { formatSavingsCurrency } from "../../../../utils/smartSave/savingsFormatters";
import SavingsProjectionChart from "./SavingsProjectionChart";
import StatusBadge from "./StatusBadge";
import { defaultMonthly, forecastGoal, formatDay, parseAmount, projectionPoints } from "./forecast";

const describe = (result, money) => {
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
      return `Add ${money(result.shortfall)} more each month to finish by ${formatDay(result.targetDay)}.`;
  }
};

const describeFinish = (result) => {
  if (result.status === "complete") return "Reached";
  if (result.finishDay) return formatDay(result.finishDay);

  return result.months === null ? "—" : "Over 50 years";
};

const Stat = ({ label, value }) => (
  <div className="min-w-0 rounded-2xl bg-slate-50 p-4">
    <dt className="text-xs font-medium text-slate-500">{label}</dt>
    <dd className="mt-1 break-words text-lg font-extrabold text-slate-950">{value}</dd>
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
  const money = (value) => formatSavingsCurrency(value, goal.currency);

  return (
    <section aria-labelledby="forecast-goal" className="min-w-0 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="forecast-goal" className="break-words text-xl font-extrabold text-slate-950">{goal.name}</h2>
          <p className="mt-1 break-words text-sm text-slate-500">
            {money(goal.saved)} of {money(goal.target)} saved · due {formatDay(result.targetDay)}
          </p>
        </div>
        <StatusBadge status={result.status} />
      </div>

      {result.status !== "complete" && (
        <div className="mt-5">
          <label htmlFor="forecast-monthly" className="text-sm font-semibold text-slate-800">
            What if you saved this much each month? ({goal.currency})
          </label>
          <div className="mt-1.5 flex flex-wrap gap-2">
            <input
              id="forecast-monthly"
              inputMode="decimal"
              autoComplete="off"
              value={text}
              onChange={(event) => setText(event.target.value)}
              aria-invalid={parsed === null}
              aria-describedby="forecast-message"
              className="min-h-11 w-full min-w-0 rounded-xl border border-slate-300 px-3.5 text-base font-semibold text-slate-900 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100 aria-[invalid=true]:border-red-400 sm:w-56"
            />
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
        </div>
      )}

      <p id="forecast-message" role="status" className={`mt-3 text-sm leading-6 ${parsed === null ? "text-red-600" : "text-slate-600"}`}>
        {parsed === null ? "Enter an amount of zero or more, with at most 2 decimal places." : describe(result, money)}
      </p>

      <dl className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(12rem,1fr))] gap-3">
        <Stat label="Still to save" value={money(result.remaining)} />
        <Stat label="Finish date" value={describeFinish(result)} />
        <Stat label="Needed each month" value={result.required === null ? "—" : money(result.required)} />
      </dl>

      {result.status !== "complete" && (
        <div className="mt-6">
          <SavingsProjectionChart points={projectionPoints(goal, monthly, today)} target={goal.target} currency={goal.currency} />
          <p className="mt-3 text-xs leading-5 text-slate-500">
            An estimate: it assumes a deposit today and one every month after, with no interest or withdrawals.
          </p>
        </div>
      )}
    </section>
  );
};

export default SavingsGoalForecast;
