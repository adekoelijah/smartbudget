import { AlertCircle, Lightbulb, RefreshCw } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";

import { BUTTON } from "../../../../components/ui/buttonStyles";
import useSavingsInsights from "../../../../hooks/useSavingsInsights";
import GoalInsightCard from "./GoalInsightCard";
import { VIEWS, inView, readView, summarizeStandings } from "./insightView";

const Overview = ({ goals }) => {
  const { attention, onTrack, reached, headline } = summarizeStandings(goals);

  return (
    <section aria-label="Insight summary" className="mt-6 flex flex-col gap-6 rounded-3xl bg-slate-950 p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
      <div className="min-w-0">
        <p className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">{headline}</p>
        <p className="mt-2 max-w-md text-sm leading-6 text-slate-400">
          {attention > 0
            ? "The most urgent goals are listed first, each with a suggested next step."
            : "Keep saving at your current pace. New advice appears here when something changes."}
        </p>
      </div>
      <dl className="grid grid-cols-3 gap-3 lg:w-96 lg:shrink-0">
        {[
          ["Need attention", attention],
          ["On track", onTrack],
          ["Reached", reached],
        ].map(([label, value]) => (
          <div key={label} className="flex min-w-0 flex-col justify-between rounded-2xl bg-white/5 p-4">
            <dt className="text-xs font-medium text-slate-400">{label}</dt>
            <dd className="mt-1 text-2xl font-bold text-white">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
};

const Filters = ({ goals, active, onChange }) => (
  <div role="group" aria-label="Filter goals" className="my-6 flex flex-wrap gap-2">
    {VIEWS.map((view) => (
      <button
        key={view.id}
        type="button"
        aria-pressed={active === view.id}
        onClick={() => onChange(view.id)}
        className={`min-h-10 rounded-full px-4 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
          active === view.id ? "bg-slate-950 text-white" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
        }`}
      >
        {view.label} ({inView(goals, view).length})
      </button>
    ))}
  </div>
);

const Loading = () => (
  <div role="status" className="mt-6 animate-pulse">
    <span className="sr-only">Loading your savings insights</span>
    <div aria-hidden="true" className="h-36 rounded-3xl bg-slate-200" />
    <div aria-hidden="true" className="mt-6 grid gap-4 lg:grid-cols-2">
      <div className="h-80 rounded-3xl bg-slate-200" />
      <div className="h-80 rounded-3xl bg-slate-200" />
    </div>
  </div>
);

const LoadError = ({ message, onRetry }) => (
  <div role="alert" className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
    <AlertCircle className="h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
    <p className="min-w-0 flex-1 text-sm text-red-800">{message}</p>
    <button type="button" onClick={onRetry} className={BUTTON.secondary}>Try again</button>
  </div>
);

const Empty = () => (
  <section className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-blue-600">
      <Lightbulb className="h-7 w-7" aria-hidden="true" />
    </div>
    <h2 className="mt-5 text-xl font-bold text-slate-950">No insights yet</h2>
    <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
      Create a savings goal and we will tell you whether it is on schedule and what to do next.
    </p>
    <Link to="/app/smart-save/goals" className={`${BUTTON.primary} mt-6`}>Go to goals</Link>
  </section>
);

const NoMatches = ({ onShowAll }) => (
  <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
    <p className="text-sm text-slate-600">No goals match this filter.</p>
    <button type="button" onClick={onShowAll} className={`${BUTTON.secondary} mt-4`}>Show all goals</button>
  </div>
);

const SavingsInsightsPage = () => {
  const { data, loading, error, reload } = useSavingsInsights();
  // The filter lives in the address bar, so reload and Back keep it.
  const [params, setParams] = useSearchParams();
  const view = readView(params);
  const show = (id) => setParams(id === VIEWS[0].id ? {} : { view: id });

  const renderContent = () => {
    if (!data) return loading ? <Loading /> : <LoadError message={error} onRetry={reload} />;

    const { goals } = data;
    const visible = inView(goals, view);

    return (
      <>
        {error && <LoadError message={`These insights may be out of date. ${error}`} onRetry={reload} />}
        {goals.length === 0 ? (
          <Empty />
        ) : (
          <>
            <Overview goals={goals} />
            <Filters goals={goals} active={view.id} onChange={show} />
            {visible.length === 0 ? (
              <NoMatches onShowAll={() => show(VIEWS[0].id)} />
            ) : (
              <div aria-busy={loading} className="grid gap-4 lg:grid-cols-2">
                {visible.map((result) => (
                  <GoalInsightCard key={result.goal.id} result={result} />
                ))}
              </div>
            )}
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
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">Savings insights</h1>
            <p className="mt-1 text-sm text-slate-500">Where each goal stands today, and what to do next.</p>
          </div>
          <button type="button" onClick={reload} disabled={loading} className={BUTTON.secondary}>
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
            Refresh
          </button>
        </header>
        {renderContent()}
      </div>
    </div>
  );
};

export default SavingsInsightsPage;
