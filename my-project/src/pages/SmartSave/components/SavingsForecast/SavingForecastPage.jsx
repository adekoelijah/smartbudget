import { AlertCircle, RefreshCw, TrendingUp } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { BUTTON as BUTTONS } from "../../../../components/ui/buttonStyles";
import useSavingsForecast from "../../../../hooks/useSavingsForecast";
import GoalPicker from "./GoalPicker";
import SavingsForecastSummary from "./SavingsForecastSummary";
import SavingsGoalForecast from "./SavingsGoalForecast";
import { formatDay, localDay, toGoal } from "./forecast";

const BUTTON = BUTTONS.secondary;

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
    <Link to="/app/smart-save/goals" className={`mt-6 ${BUTTONS.primary}`}>
      Go to goals
    </Link>
  </section>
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
            <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Savings forecast</h1>
            <p className="mt-1 text-sm text-slate-500">See when you could reach each active goal, and what it takes. Figures are calculated for {formatDay(today)}.</p>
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
