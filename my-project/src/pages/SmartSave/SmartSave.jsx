import { RefreshCw, Target } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { BUTTON } from "../../components/ui/buttonStyles";
import useSmartSaveOverview from "../../hooks/useSmartSaveOverview";
import { SectionError } from "../../components/ui/Panel";
import { Attention, EmergencyFund, Goals, RecentActivity, SummaryBand } from "./components/Overview/OverviewSections";
import { findAttention, summarizeOverview } from "./components/Overview/overviewView";
import { localDay } from "./components/SavingsForecast/forecast";

const PAIR = "grid grid-cols-[repeat(auto-fit,minmax(min(100%,22rem),1fr))] gap-6";

const Loading = () => (
  <div role="status" className="mt-6 animate-pulse space-y-6">
    <span className="sr-only">Loading your savings overview</span>
    <div aria-hidden="true" className="h-64 rounded-3xl bg-slate-200" />
    <div aria-hidden="true" className="h-48 rounded-3xl bg-slate-200" />
  </div>
);

const GetStarted = () => (
  <section className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-blue-600">
      <Target className="h-7 w-7" aria-hidden="true" />
    </div>
    <h2 className="mt-5 text-xl font-bold text-slate-950">Start with a savings goal</h2>
    <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
      Name what you are saving for and how much it costs. Then make a plan and see whether you are on track.
    </p>
    <Link to="/app/smart-save/goals" className={`${BUTTON.primary} mt-6`}>Create a goal</Link>
  </section>
);

const SmartSaveOverviewPage = () => {
  const { sections, loading, reload } = useSmartSaveOverview();
  // Fixed for the visit, so figures cannot shift between renders.
  const [today] = useState(() => localDay(new Date()));

  const { goals, plans, insights, activity, fund } = sections;
  // Recomputed only when a section changes, not on every render.
  const derived = useMemo(() => {
    if (!goals.data) return null;

    return {
      summary: summarizeOverview(goals.data, plans.data, today),
      attention: findAttention({ goals: goals.data, plans: plans.data, insights: insights.data }, today),
    };
  }, [goals.data, plans.data, insights.data, today]);

  const renderContent = () => {
    // Everything else on the page is about goals, so their first load matters most.
    if (!derived) return goals.pending ? <Loading /> : <SectionError section={goals} onRetry={reload} />;

    const { summary, attention } = derived;
    const complete = Boolean(plans.data && insights.data);
    const loadingFigure = (section, value) => (section.pending ? undefined : value);

    return (
      <div className="mt-6 space-y-6">
        <SectionError section={goals} onRetry={reload} />
        <SectionError section={plans} onRetry={reload} />
        {summary.hasGoals ? (
          <>
            <SummaryBand
              summary={plans.pending ? { ...summary, plannedMonthly: undefined } : summary}
              savedThisMonth={loadingFigure(activity, activity.data?.totals.savedThisMonth ?? null)}
              attention={plans.pending || insights.pending ? undefined : complete ? attention.length : null}
            />
            <Attention items={attention} complete={complete} insights={insights} onRetry={reload} />
            <Goals summary={summary} />
            <div className={PAIR}>
              <RecentActivity section={activity} onRetry={reload} />
              <EmergencyFund section={fund} onRetry={reload} />
            </div>
          </>
        ) : (
          <>
            <GetStarted />
            <EmergencyFund section={fund} onRetry={reload} />
          </>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-full bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">Smart Save</h1>
            <p className="mt-1 text-sm text-slate-500">Where your savings stand and what to do next.</p>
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

export default SmartSaveOverviewPage;
