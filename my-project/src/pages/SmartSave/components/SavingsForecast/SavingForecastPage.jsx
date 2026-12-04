import { AlertCircle, RefreshCw, TrendingUp } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import useSavingsForecast from "../../../../hooks/useSavingsForecast";
import SavingsForecastSummary from "./SavingsForecastSummary";
import SavingsGoalForecast from "./SavingsGoalForecast";
import StatusBadge from "./StatusBadge";
import { defaultMonthly, forecastGoal, localDay, toGoal } from "./forecast";

const BUTTON =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-50";

const Loading = () => (
  <div role="status" className="mt-6 animate-pulse space-y-4">
    <span className="sr-only">Loading your forecast</span>
    <div aria-hidden="true" className="h-24 rounded-2xl bg-slate-200" />
    <div aria-hidden="true" className="h-96 rounded-3xl bg-slate-200" />
  </div>
);

const LoadError = ({ message, onRetry }) => (
  <div role="alert" className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
    <AlertCircle className="h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
    <p className="min-w-0 flex-1 text-sm text-red-800">{message}</p>
    <button type="button" onClick={onRetry} className={BUTTON}>Try again</button>
  </div>
);

const Empty = () => (
  <section className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-blue-600">
      <TrendingUp className="h-7 w-7" aria-hidden="true" />
    </div>
    <h2 className="mt-5 text-xl font-bold text-slate-950">Nothing to forecast yet</h2>
    <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
      Create a savings goal with a target date to see when you could reach it.
    </p>
    <Link to="/app/smart-save/goals" className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-blue-600 px-5 text-sm font-bold text-white hover:bg-blue-700">
      Go to goals
    </Link>
  </section>
);

// A dropdown on small screens, a list beside the forecast on large ones.
const GoalPicker = ({ goals, today, selected, onSelect }) => (
  <nav aria-label="Choose a goal" className="min-w-0">
    <label className="block lg:hidden">
      <span className="text-sm font-semibold text-slate-800">Goal</span>
      <select
        value={selected}
        onChange={(event) => onSelect(event.target.value)}
        className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900"
      >
        {goals.map((goal) => (
          <option key={goal.id} value={goal.id}>{goal.name}</option>
        ))}
      </select>
    </label>

    <ul className="hidden space-y-2 lg:block">
      {goals.map((goal) => (
        <li key={goal.id}>
          <button
            type="button"
            aria-current={goal.id === selected ? "true" : undefined}
            onClick={() => onSelect(goal.id)}
            className={`flex w-full items-center justify-between gap-3 rounded-2xl border bg-white p-4 text-left transition focus-visible:outline-2 focus-visible:outline-blue-600 ${
              goal.id === selected ? "border-blue-600 ring-1 ring-blue-600" : "border-slate-200 hover:border-slate-300"
            }`}
          >
            <span className="min-w-0 truncate text-sm font-bold text-slate-900">{goal.name}</span>
            <StatusBadge status={forecastGoal(goal, defaultMonthly(goal, today), today).status} />
          </button>
        </li>
      ))}
    </ul>
  </nav>
);

const SavingForecastPage = () => {
  const { data, loading, error, reload } = useSavingsForecast();
  const [params, setParams] = useSearchParams();
  // Fixed for the visit, so figures cannot shift between renders.
  const [today] = useState(() => localDay(new Date()));

  const goals = data ? data.goals.map((goal) => toGoal(goal, data.plans)) : [];
  const selected = goals.find(({ id }) => id === params.get("goal")) ?? goals[0];

  const renderContent = () => {
    if (!data) return loading ? <Loading /> : <LoadError message={error} onRetry={reload} />;

    return (
      <>
        {error && <LoadError message={`These figures may be out of date. ${error}`} onRetry={reload} />}
        {data.plansFailed && (
          <p role="status" className="mt-4 text-xs text-amber-800">
            Your saving plans could not be loaded, so plan amounts are missing.
          </p>
        )}
        {!selected ? (
          <Empty />
        ) : (
          <>
            <SavingsForecastSummary goals={goals} today={today} />
            <div className="mt-6 grid items-start gap-4 lg:grid-cols-[18rem_minmax(0,1fr)]">
              <GoalPicker goals={goals} today={today} selected={selected.id} onSelect={(goal) => setParams({ goal })} />
              <SavingsGoalForecast key={selected.id} goal={selected} today={today} />
            </div>
          </>
        )}
      </>
    );
  };

  return (
    <div className="min-h-full bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">Savings forecast</h1>
            <p className="mt-1 text-sm text-slate-500">See when you could reach each active goal, and what it takes.</p>
          </div>
          <button type="button" onClick={reload} disabled={loading} className={BUTTON}>
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
            Refresh
          </button>
        </header>
        {renderContent()}
      </div>
    </div>
  );
};

export default SavingForecastPage;
