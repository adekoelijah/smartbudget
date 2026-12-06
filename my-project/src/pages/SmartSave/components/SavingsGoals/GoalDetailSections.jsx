import { CheckCircle2, Clock } from "lucide-react";
import { useState } from "react";

import { forecastGoal, formatDay } from "../SavingsForecast/forecast";

const Tile = ({ label, children, note, noteClassName = "text-slate-400" }) => (
  <div className="min-w-0 rounded-2xl bg-white/5 p-4">
    <dt className="text-xs font-medium text-slate-400">{label}</dt>
    <dd className="mt-1 break-words text-lg font-bold text-white">{children}</dd>
    {note && <p className={`mt-1 text-xs leading-5 ${noteClassName}`}>{note}</p>}
  </div>
);

// `finish` is { text, note, isLate } describing the projected finish.
export const ProgressCard = ({ goal, analysis, pace, finish, gap, money }) => {
  const percent = Math.floor(goal.progress);
  const isDone = goal.remainingAmount <= 0;
  const FinishIcon = finish.isLate ? Clock : CheckCircle2;

  return (
    <section aria-labelledby="progress-title" className="rounded-3xl bg-slate-950 p-6 sm:p-8">
      <h2 id="progress-title" className="sr-only">
        Progress
      </h2>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-400">Saved so far</p>
          <p className="mt-1 break-words text-4xl font-extrabold tracking-tight text-white sm:text-5xl">{money(goal.currentAmount)}</p>
          <p className="mt-1 text-sm text-slate-400">of {money(goal.targetAmount)} target</p>
        </div>
        <p className="text-right">
          <span className="block text-3xl font-extrabold text-blue-400">{percent}%</span>
          <span className="text-sm text-slate-400">{isDone ? "Goal reached" : `${money(goal.remainingAmount)} to go`}</span>
        </p>
      </div>

      <div
        role="progressbar"
        aria-label={`${goal.name} progress`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="mt-6 h-3 overflow-hidden rounded-full bg-white/10"
      >
        <div className="h-full rounded-full bg-blue-500" style={{ width: `${goal.progress}%` }} />
      </div>

      {!isDone && !analysis.isOverdue && (
        <dl className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Tile label="Needed to finish on time">{money(analysis.required)} a month</Tile>
          <Tile label="Your actual pace" note="Average of the last 3 months">
            {money(pace)} a month
          </Tile>
          <Tile label="Projected finish" note={finish.note} noteClassName={finish.isLate ? "text-amber-300" : "text-emerald-300"}>
            <span className="inline-flex items-center gap-2">
              <FinishIcon className={`h-4 w-4 shrink-0 ${finish.isLate ? "text-amber-300" : "text-emerald-300"}`} aria-hidden="true" />
              {finish.text}
            </span>
          </Tile>
          <Tile label="Gap to close" note={gap > 0 ? "more each month to finish on time" : "You are saving enough"}>
            {gap > 0 ? money(gap) : "None"}
          </Tile>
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

export const WhatIfCard = ({ engineGoal, pace, required, today, money }) => {
  const [extra, setExtra] = useState(0);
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
