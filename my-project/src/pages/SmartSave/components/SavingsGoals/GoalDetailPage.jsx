import { ArrowLeft, History, Minus, Plus, TrendingUp } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { BUTTON } from "../../../../components/ui/buttonStyles";
import useGoalEntries from "../../../../hooks/useGoalEntries";
import useGoalSurplus from "../../../../hooks/useGoalSurplus";
import useSavingsGoals from "../../../../hooks/useSavingsGoals";
import { formatSavingsCurrency } from "../../../../utils/smartSave/savingsFormatters";
import { forecastGoal, formatDay, localDay } from "../SavingsForecast/forecast";
import CoachPanel from "./CoachPanel";
import EntryDialog from "./EntryDialog";
import { ContributionsChart, ProgressCard, WhatIfCard } from "./GoalDetailSections";
import HistoryDialog from "./HistoryDialog";
import { ErrorBanner } from "./GoalsPageSections";
import { goalAdvice } from "./goalCoach";
import { analyzeGoal, freeAfterOthers } from "./goalEngine";
import { PACE_STYLES, monthlyTotals, paceMonthly, paceStatus } from "./goalProgress";
import { STATUS_STYLES, categoryLabel, describeTimeRemaining, formatTargetDate, getDaysRemaining } from "./goalView";
import { getMoneyActions } from "./ledgerForm";

const GOALS_PATH = "/app/smart-save/goals";

const toEngine = (goal) => ({ target: goal.targetAmount, saved: goal.currentAmount, targetDate: goal.targetDate });

const BackLink = () => (
  <Link to={GOALS_PATH} className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-blue-700 hover:underline">
    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
    Savings goals
  </Link>
);

const Shell = ({ children }) => (
  <div className="min-h-full bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
    <div className="mx-auto max-w-6xl">{children}</div>
  </div>
);

const GoalDetailPage = () => {
  const { goalId } = useParams();
  const { goals, loadError, reload, record, undo } = useSavingsGoals();
  const [version, setVersion] = useState(0);
  const entriesState = useGoalEntries(goalId, version);
  const surplusState = useGoalSurplus();
  const [dialog, setDialog] = useState(null);
  const today = localDay(new Date());

  const goal = goals?.find(({ id }) => id === goalId);
  const { entries } = entriesState;
  const now = new Date();

  const free = useMemo(() => {
    const average = surplusState.surplus?.averageSurplus;
    if (!goal || goal.currency !== "NGN" || average === null || average === undefined) return null;

    const others = goals
      .filter((item) => item.id !== goal.id && item.status === "active" && item.currency === "NGN")
      .map((item) => analyzeGoal(toEngine(item), today).required ?? 0);
    return freeAfterOthers(average, others);
    // `today` is rebuilt every render; the calendar day is what matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [goals, goal, surplusState.surplus, today.y, today.m, today.d]);

  if (!goals) {
    if (loadError) {
      return (
        <Shell>
          <BackLink />
          <ErrorBanner title="Unable to load this goal" message={loadError} onRetry={reload} />
        </Shell>
      );
    }
    return (
      <Shell>
        <BackLink />
        <div role="status" className="mt-6 animate-pulse space-y-4">
          <span className="sr-only">Loading goal</span>
          <div aria-hidden="true" className="h-9 w-1/2 rounded bg-slate-200" />
          <div aria-hidden="true" className="h-40 rounded-3xl bg-slate-200" />
          <div aria-hidden="true" className="h-64 rounded-3xl bg-slate-200" />
        </div>
      </Shell>
    );
  }

  if (!goal) {
    return (
      <Shell>
        <BackLink />
        <div role="status" className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <h1 className="text-xl font-bold text-slate-950">Goal not found</h1>
          <p className="mt-2 text-sm text-slate-500">It may have been deleted, or the link is wrong.</p>
          <Link to={GOALS_PATH} className={`mt-5 ${BUTTON.primary}`}>
            Back to your goals
          </Link>
        </div>
      </Shell>
    );
  }

  const money = (value) => formatSavingsCurrency(value, goal.currency);
  const engineGoal = toEngine(goal);
  const analysis = analyzeGoal(engineGoal, today, free);
  const pace = entries ? paceMonthly(entries, goal.createdAt, now) : 0;
  const forecast = forecastGoal(engineGoal, pace, today);
  const gap = analysis.required === null ? 0 : Math.max(Math.round((analysis.required - pace) * 100) / 100, 0);
  const pacing = paceStatus(goal, now);
  const badge = goal.status === "active" && pacing ? PACE_STYLES[pacing] : STATUS_STYLES[goal.status];
  const days = goal.status === "completed" ? null : getDaysRemaining(goal.targetDate);
  const actions = getMoneyActions(goal);

  const projected = forecast.finishDay ? formatDay(forecast.finishDay, { month: "short", year: "numeric" }) : "Not at this pace";
  const advice = goalAdvice({ goal, analysis, pace, entriesCount: entries?.length ?? 0, surplus: surplusState.surplus, today, money });
  const afterChange = async (change) => {
    await change();
    setVersion((current) => current + 1);
  };

  return (
    <Shell>
      <BackLink />
      <header className="mt-1 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="break-words text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">{goal.name}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {categoryLabel(goal.category)} · {goal.priority[0].toUpperCase() + goal.priority.slice(1)} priority · target {formatTargetDate(goal.targetDate)}
            {days !== null && <> · <strong className="text-slate-800">{days > 0 ? `${describeTimeRemaining(days)} left` : describeTimeRemaining(days)}</strong></>}
          </p>
        </div>
        <span className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold ${badge.className}`}>{badge.label}</span>
      </header>

      <div className="mt-4 flex flex-wrap gap-2">
        {actions.canDeposit && (
          <button type="button" onClick={() => setDialog("deposit")} className={BUTTON.primary}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add money
          </button>
        )}
        {actions.canWithdraw && (
          <button type="button" onClick={() => setDialog("withdrawal")} className={BUTTON.secondary}>
            <Minus className="h-4 w-4" aria-hidden="true" />
            Withdraw
          </button>
        )}
        <button type="button" onClick={() => setDialog("history")} className={BUTTON.secondary}>
          <History className="h-4 w-4" aria-hidden="true" />
          History
        </button>
        {goal.status === "active" && (
          <Link to={`/app/smart-save/forecast?goal=${goal.id}`} className={BUTTON.secondary}>
            <TrendingUp className="h-4 w-4" aria-hidden="true" />
            Forecast
          </Link>
        )}
      </div>

      <div className="mt-5 space-y-5">
        <ProgressCard goal={goal} analysis={analysis} pace={pace} projected={projected} gap={gap} />

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
          <div className="space-y-5">
            {entriesState.error && <ErrorBanner title="Unable to load your entries" message={entriesState.error} onRetry={entriesState.reload} />}
            {entries && <ContributionsChart months={monthlyTotals(entries, now)} required={analysis.required} money={money} />}
            {!entries && !entriesState.error && <div role="status" aria-label="Loading contributions" className="h-64 animate-pulse rounded-3xl bg-slate-200" />}
            {goal.remainingAmount > 0 && !analysis.isOverdue && entries && (
              <WhatIfCard key={`${pace}-${goal.currentAmount}`} goal={goal} engineGoal={engineGoal} pace={pace} required={analysis.required} today={today} />
            )}
          </div>

          <CoachPanel label="Advice for this goal" advice={advice}>
            {surplusState.error && (
              <p role="alert" className="mt-4 text-sm text-red-300">
                {surplusState.error}{" "}
                <button type="button" onClick={surplusState.reload} className="font-semibold underline">
                  Try again
                </button>
              </p>
            )}
          </CoachPanel>
        </div>
      </div>

      {dialog === "deposit" || dialog === "withdrawal" ? (
        <EntryDialog type={dialog} goal={goal} onClose={() => setDialog(null)} onSubmit={(entry, key) => afterChange(() => record(goal.id, entry, key))} />
      ) : null}
      {dialog === "history" && <HistoryDialog goal={goal} onClose={() => setDialog(null)} onUndo={(entryId) => afterChange(() => undo(goal.id, entryId))} />}
    </Shell>
  );
};

export default GoalDetailPage;
