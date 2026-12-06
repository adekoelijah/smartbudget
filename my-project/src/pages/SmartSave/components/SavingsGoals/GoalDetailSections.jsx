import { useState } from "react";

import { formatSavingsCurrency } from "../../../../utils/smartSave/savingsFormatters";
import { forecastGoal, formatDay } from "../SavingsForecast/forecast";

const Stat = ({ label, value, tone = "text-slate-950" }) => (
  <div className="min-w-0">
    <dt className="text-xs text-slate-500">{label}</dt>
    <dd className={`mt-0.5 break-words text-base font-bold sm:text-lg ${tone}`}>{value}</dd>
  </div>
);

export const ProgressCard = ({ goal, analysis, pace, projected, gap }) => {
  const money = (value) => formatSavingsCurrency(value, goal.currency);
  const percent = Math.floor(goal.progress);
  const isDone = goal.remainingAmount <= 0;

  return (
    <section aria-labelledby="progress-title" className="rounded-3xl border border-slate-200 bg-white p-6">
      <h2 id="progress-title" className="sr-only">
        Progress
      </h2>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="break-words text-3xl font-extrabold tracking-tight text-slate-950">
          {money(goal.currentAmount)} <span className="text-base font-medium text-slate-500">of {money(goal.targetAmount)}</span>
        </p>
        <p className="text-sm font-semibold text-blue-700">
          {percent}% saved{!isDone && <> · {money(goal.remainingAmount)} to go</>}
        </p>
      </div>

      <div
        role="progressbar"
        aria-label={`${goal.name} progress`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="mt-4 h-3 overflow-hidden rounded-full bg-slate-100"
      >
        <div className="h-full rounded-full bg-blue-600" style={{ width: `${goal.progress}%` }} />
      </div>

      {!isDone && !analysis.isOverdue && (
        <dl className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Stat label="Needed to finish on time" value={`${money(analysis.required)} a month`} />
          <Stat label="Your actual pace" value={`${money(pace)} a month`} />
          <Stat label="Projected finish" value={projected} tone={gap > 0 ? "text-amber-700" : "text-emerald-700"} />
          <Stat label="Gap to close" value={gap > 0 ? `${money(gap)} a month` : "None"} />
        </dl>
      )}
    </section>
  );
};

const BAR_AREA = 160;

// Bars are scaled to the larger of the biggest month and the amount needed.
// The same figures are in a table for screen readers.
export const ContributionsChart = ({ months, required, money }) => {
  const peak = Math.max(required ?? 0, ...months.map((month) => month.amount), 1);
  const neededAt = required ? (required / peak) * BAR_AREA : null;

  return (
    <section aria-labelledby="chart-title" className="rounded-3xl border border-slate-200 bg-white p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="chart-title" className="text-base font-bold text-slate-950">
          Monthly contributions
        </h2>
        {required ? <p className="text-xs text-slate-500">Dashed line = {money(required)} needed</p> : null}
      </div>

      <div aria-hidden="true" className="relative mt-6 flex items-end gap-2 sm:gap-4" style={{ height: BAR_AREA + 24 }}>
        {neededAt !== null && (
          <div className="absolute inset-x-0 border-t-2 border-dashed border-amber-500" style={{ bottom: neededAt + 20 }} />
        )}
        {months.map((month) => (
          <div key={month.key} className="flex min-w-0 flex-1 flex-col items-center justify-end">
            <span className="mb-1 text-[11px] font-semibold text-slate-700">{month.amount > 0 ? money(month.amount).replace(/\.00$/, "") : ""}</span>
            <div
              className={`w-full max-w-16 rounded-t-lg ${month.isCurrent ? "bg-blue-600" : "bg-blue-200"}`}
              style={{ height: Math.max((month.amount / peak) * BAR_AREA, month.amount > 0 ? 3 : 0) }}
            />
            <span className="mt-1.5 h-4 w-full truncate text-center text-[11px] text-slate-500">{month.label}</span>
          </div>
        ))}
      </div>

      <table className="sr-only">
        <caption>Amount saved in each of the last {months.length} months</caption>
        <thead>
          <tr>
            <th scope="col">Month</th>
            <th scope="col">Saved</th>
          </tr>
        </thead>
        <tbody>
          {months.map((month) => (
            <tr key={month.key}>
              <th scope="row">{month.label}</th>
              <td>{money(month.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
};

const STEP = 1000;

export const WhatIfCard = ({ goal, engineGoal, pace, required, today }) => {
  const [extra, setExtra] = useState(0);
  const money = (value) => formatSavingsCurrency(value, goal.currency);
  const max = Math.ceil(Math.max(required ?? 0, pace, 10 * STEP) / STEP) * STEP;
  const monthly = Math.round((pace + extra) * 100) / 100;
  const { months, finishDay, targetDay } = forecastGoal(engineGoal, monthly, today);

  let result;
  if (months === null) result = `Saving ${money(monthly)} a month, this goal does not finish. Slide to see what an extra amount does.`;
  else if (!finishDay) result = `Saving ${money(monthly)} a month, this goal would take over 50 years.`;
  else {
    const late = targetDay && Date.UTC(finishDay.y, finishDay.m, finishDay.d) > Date.UTC(targetDay.y, targetDay.m, targetDay.d);
    result = `Saving ${money(monthly)} a month, you finish in ${months} ${months === 1 ? "month" : "months"}, around ${formatDay(finishDay, { month: "short", year: "numeric" })}. ${
      late ? "That is after your target date." : "That is on or before your target date."
    }`;
  }

  return (
    <section aria-labelledby="whatif-title" className="rounded-3xl border border-slate-200 bg-white p-6">
      <h2 id="whatif-title" className="text-base font-bold text-slate-950">
        What if I save a bit more?
      </h2>
      <div className="mt-3 flex items-baseline justify-between gap-3 text-sm">
        <label htmlFor="extra-monthly" className="text-slate-600">
          Extra each month
        </label>
        <output htmlFor="extra-monthly" className="font-bold text-blue-700">
          +{money(extra)}
        </output>
      </div>
      <input
        id="extra-monthly"
        type="range"
        min={0}
        max={max}
        step={STEP}
        value={extra}
        onChange={(event) => setExtra(Number(event.target.value))}
        className="mt-2 h-6 w-full accent-blue-600"
      />
      <p role="status" className="mt-3 rounded-2xl bg-slate-50 p-3 text-sm leading-6 text-slate-700">
        {result}
      </p>
    </section>
  );
};
