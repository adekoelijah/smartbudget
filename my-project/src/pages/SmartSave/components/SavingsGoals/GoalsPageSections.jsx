import { AlertCircle, Plus, RefreshCw, Target } from "lucide-react";
import { Link } from "react-router-dom";

import { formatSavingsCurrency } from "../../../../utils/smartSave/savingsFormatters";
import { FEASIBILITY_STYLES } from "./goalEngine";
import { describeSurplusBasis } from "./goalView";

const PRIMARY_BUTTON =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

export const NEW_GOAL_PATH = "/app/smart-save/goals/new";

export const GoalsHeader = ({ isRefreshing, onRefresh }) => (
  <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
    <div className="min-w-0">
      <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">Savings goals</h1>
      <p className="mt-1 text-sm text-slate-500">Plan for what is next. We do the maths and give you advice from your own numbers.</p>
    </div>

    <div className="flex shrink-0 items-center gap-2">
      <button
        type="button"
        onClick={onRefresh}
        disabled={isRefreshing}
        aria-label="Refresh savings goals"
        title="Refresh"
        className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-blue-200 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <RefreshCw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} aria-hidden="true" />
      </button>
      <Link to={NEW_GOAL_PATH} className={PRIMARY_BUTTON}>
        <Plus className="h-4 w-4" aria-hidden="true" />
        New goal
      </Link>
    </div>
  </header>
);

const Tile = ({ label, value, note, tone = "text-white" }) => (
  <div className="min-w-0 rounded-2xl bg-white/5 p-4">
    <dt className="text-xs font-medium text-slate-400">{label}</dt>
    <dd className={`mt-1 break-words text-xl font-extrabold tracking-tight sm:text-2xl ${tone}`}>{value}</dd>
    {note && <p className="mt-1 text-xs leading-5 text-slate-400">{note}</p>}
  </div>
);

const HEALTH_TONE = { comfortable: "text-emerald-300", tight: "text-amber-300", unrealistic: "text-red-300", unknown: "text-slate-300" };

// `plan` is from buildPlan; `surplusState` from useGoalSurplus.
export const GoalsOverview = ({ summary, plan, surplusState }) => {
  const { isMixedCurrency, currency } = summary;
  const money = (amount) => formatSavingsCurrency(amount, currency);
  const naira = (amount) => formatSavingsCurrency(amount, "NGN");
  const { surplus, loading, error, reload } = surplusState;
  const { health } = plan;
  const percent = health.ratio === null ? null : Math.round(health.ratio * 100);

  return (
    <section aria-label="Savings goal summary" className="mt-6 rounded-3xl bg-slate-950 p-5 sm:p-6">
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Tile
          label="Total saved"
          value={isMixedCurrency ? "Mixed currencies" : money(summary.totalSaved)}
          note={isMixedCurrency ? "Goals use different currencies, so totals are hidden." : `of ${money(summary.totalTarget)} · ${Math.floor(summary.overallProgress)}%`}
        />
        <Tile
          label="Needed each month"
          value={plan.rows.length ? naira(plan.needed) : "None"}
          note={`across ${plan.rows.length} active ${plan.rows.length === 1 ? "goal" : "goals"} in naira`}
        />
        <Tile
          label="Average spare money a month"
          value={loading ? "Checking…" : error ? "Unavailable" : surplus?.averageSurplus == null ? "No data yet" : naira(surplus.averageSurplus)}
          note={
            error ? (
              <>
                {error}{" "}
                <button type="button" onClick={reload} className="font-semibold text-white underline">
                  Try again
                </button>
              </>
            ) : (
              `income minus spending. ${describeSurplusBasis(surplus)}`
            )
          }
        />
        <Tile
          label="Plan health"
          tone={HEALTH_TONE[health.status]}
          value={FEASIBILITY_STYLES[health.status].label + (percent === null ? "" : ` · ${percent}%`)}
          note={
            health.status === "unknown"
              ? "Import a bank statement to check your plan."
              : health.spare >= 0
                ? `${naira(health.spare)} spare each month`
                : `${naira(Math.abs(health.spare))} short each month`
          }
        />
      </dl>
      {summary.excluded > 0 && <p className="mt-3 text-xs text-slate-400">Cancelled and expired goals are not counted.</p>}
    </section>
  );
};

export const GoalGroup = ({ id, title, count, children }) => (
  <section aria-labelledby={id} className="mt-8">
    <h2 id={id} className="mb-4 flex items-center gap-2 text-lg font-bold text-slate-950">
      {title}
      <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-700">{count}</span>
    </h2>
    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,20rem),1fr))] gap-4">{children}</div>
  </section>
);

export const ErrorBanner = ({ title, message, onRetry }) => (
  <div role="alert" className="mt-5 flex flex-wrap items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
    <AlertCircle className="h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
    <div className="min-w-0 flex-1">
      <p className="text-sm font-bold text-red-900">{title}</p>
      <p className="mt-0.5 text-sm text-red-700">{message}</p>
    </div>
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100"
      >
        <RefreshCw className="h-4 w-4" aria-hidden="true" />
        Try again
      </button>
    )}
  </div>
);

export const GoalsSkeleton = () => (
  <div role="status" className="mt-6 animate-pulse">
    <span className="sr-only">Loading savings goals</span>
    <div aria-hidden="true" className="h-44 rounded-3xl bg-slate-200" />
    <div aria-hidden="true" className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {[0, 1, 2].map((key) => (
        <div key={key} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex gap-4">
            <div className="h-16 w-16 rounded-full bg-slate-200" />
            <div className="flex-1 space-y-2 pt-2">
              <div className="h-4 w-2/3 rounded bg-slate-200" />
              <div className="h-3 w-full rounded bg-slate-100" />
            </div>
          </div>
          <div className="h-8 w-1/2 rounded bg-slate-100" />
          <div className="h-7 w-full rounded bg-slate-100" />
        </div>
      ))}
    </div>
  </div>
);

export const GoalsEmptyState = () => (
  <div className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-blue-600">
      <Target className="h-7 w-7" aria-hidden="true" />
    </div>
    <h2 className="mt-5 text-xl font-bold text-slate-950">Start your first savings goal</h2>
    <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
      Name what you are saving for, set a target amount and date, and track your progress here.
    </p>
    <Link to={NEW_GOAL_PATH} className={`mt-6 ${PRIMARY_BUTTON}`}>
      <Plus className="h-4 w-4" aria-hidden="true" />
      Create a goal
    </Link>
  </div>
);
