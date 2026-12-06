import { Info, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import useGoalPace from "../../../../hooks/useGoalPace";
import useGoalSurplus from "../../../../hooks/useGoalSurplus";
import useSavingsGoals from "../../../../hooks/useSavingsGoals";
import { localDay } from "../SavingsForecast/forecast";
import CoachPanel from "./CoachPanel";
import DeleteSavingsGoalModal from "./DeleteSavingsGoalModal";
import EntryDialog from "./EntryDialog";
import GoalCard from "./GoalCard";
import GoalFormModal from "./GoalFormModal";
import HistoryDialog from "./HistoryDialog";
import {
  ErrorBanner,
  GoalGroup,
  GoalsEmptyState,
  GoalsHeader,
  GoalsOverview,
  GoalsSkeleton,
} from "./GoalsPageSections";
import { overviewAdvice } from "./goalCoach";
import { SORTS, findGoals, groupGoals, makeMoney, summarizeGoals } from "./goalView";
import { buildPlan } from "./goalsPlan";

const CONTROL =
  "min-h-11 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100";

const naira = makeMoney("NGN");

const Toolbar = ({ query, sort, onChange }) => (
  <div className="mt-6 flex flex-col gap-3 sm:flex-row">
    <label className="relative min-w-0 flex-1">
      <span className="sr-only">Search goals</span>
      <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" aria-hidden="true" />
      <input
        type="search"
        value={query}
        onChange={(event) => onChange("q", event.target.value)}
        placeholder="Search by name or category"
        className={`${CONTROL} w-full pl-10 pr-3`}
      />
    </label>
    <label className="flex items-center gap-2 text-sm text-slate-500">
      Sort by
      <select value={sort} onChange={(event) => onChange("sort", event.target.value)} className={`${CONTROL} flex-1 px-3`}>
        {SORTS.map(({ id, label }) => (
          <option key={id} value={id}>
            {label}
          </option>
        ))}
      </select>
    </label>
  </div>
);

const SavingsGoalsPage = () => {
  const { goals, loading, loadError, busyId, reload, update, remove, setStatus, record, undo } = useSavingsGoals();
  const surplusState = useGoalSurplus();
  const { recent, reload: reloadPace } = useGoalPace();
  // Search and sort live in the address bar, so reload and Back keep them.
  const [params, setParams] = useSearchParams();
  // At most one dialog is open: { type: "edit" | "delete" | "deposit" | "withdrawal" | "history", goal }
  const [dialog, setDialog] = useState(null);
  const [actionError, setActionError] = useState("");

  const query = params.get("q") ?? "";
  const sort = SORTS.some(({ id }) => id === params.get("sort")) ? params.get("sort") : SORTS[0].id;

  const today = localDay(new Date());
  const plan = useMemo(
    () => (goals ? buildPlan(goals, surplusState.surplus, today, recent) : null),
    // `today` is rebuilt every render; the calendar day is what matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [goals, surplusState.surplus, recent, today.y, today.m, today.d]
  );

  const setFilter = (name, value) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value) next.set(name, value);
        else next.delete(name);
        return next;
      },
      { replace: true }
    );

  const openDialog = (type, goal) => {
    setActionError("");
    setDialog({ type, goal });
  };
  const closeDialog = () => setDialog(null);
  // The latest copy of the dialog's goal, so its figures follow each change.
  const current = dialog?.goal && (goals?.find(({ id }) => id === dialog.goal.id) ?? dialog.goal);

  const changeStatus = (goal, action) => {
    setActionError("");
    setStatus(goal.id, action).catch((error) => setActionError(error.message));
  };

  const renderGoals = () => {
    if (!goals) return loading ? <GoalsSkeleton /> : null;
    if (goals.length === 0) return <GoalsEmptyState />;

    const groups = groupGoals(findGoals(goals, { query, sort }));
    const advice = overviewAdvice({
      rows: plan.rows,
      neededTotal: plan.needed,
      health: plan.health,
      surplus: surplusState.surplus,
      today,
      money: naira,
    });
    // The goal asking most of each month is where a "what if" helps most.
    const first = [...plan.rows].sort((a, b) => (b.analysis.required ?? 0) - (a.analysis.required ?? 0))[0]?.goal;

    return (
      <>
        <GoalsOverview summary={summarizeGoals(goals)} plan={plan} surplusState={surplusState} />
        <p className="mt-3 flex items-start gap-2 text-xs leading-5 text-slate-500">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          Add or withdraw to record money you have moved yourself. SmartBudget does not move money.
        </p>
        <Toolbar query={query} sort={sort} onChange={setFilter} />

        <div className="mt-2 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0">
            {groups.length === 0 && (
              <p role="status" className="mt-8 rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
                No goals match your search.
              </p>
            )}

            {groups.map((group) => (
              <GoalGroup key={group.key} id={`savings-goals-${group.key}`} title={group.title} count={group.goals.length}>
                {group.goals.map((goal) => (
                  <GoalCard
                    key={goal.id}
                    goal={goal}
                    row={plan.byId.get(goal.id)}
                    isBusy={busyId === goal.id}
                    onEdit={(item) => openDialog("edit", item)}
                    onDelete={(item) => openDialog("delete", item)}
                    onPause={(item) => changeStatus(item, "pause")}
                    onResume={(item) => changeStatus(item, "resume")}
                    onMoney={openDialog}
                  />
                ))}
              </GoalGroup>
            ))}
          </div>

          {advice && first && (
            <div className="xl:sticky xl:top-6 xl:mt-8">
              <CoachPanel label="Advice across your goals" advice={advice}>
                <Link
                  to={`/app/smart-save/goals/${first.id}`}
                  className="mt-5 inline-flex min-h-10 w-full items-center justify-center rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  Try a “what if” on {first.name}
                </Link>
              </CoachPanel>
            </div>
          )}
        </div>
      </>
    );
  };

  return (
    <div className="min-h-full bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <GoalsHeader isRefreshing={loading} onRefresh={() => {
          reload();
          surplusState.reload();
          reloadPace();
        }} />

        {actionError && <ErrorBanner title="Action could not be completed" message={actionError} />}
        {loadError && <ErrorBanner title="Unable to load savings goals" message={loadError} onRetry={reload} />}

        {renderGoals()}
      </div>

      {/* Dialogs mount only while open, so each opening starts fresh. */}
      {dialog?.type === "edit" && (
        <GoalFormModal goal={dialog.goal} onClose={closeDialog} onSubmit={(changes) => update(dialog.goal.id, changes)} />
      )}
      {(dialog?.type === "deposit" || dialog?.type === "withdrawal") && (
        <EntryDialog type={dialog.type} goal={current} onClose={closeDialog} onSubmit={(entry, key) => record(current.id, entry, key).then(reloadPace)} />
      )}
      {dialog?.type === "history" && <HistoryDialog goal={current} onClose={closeDialog} onUndo={(entryId) => undo(current.id, entryId).then(reloadPace)} />}
      {dialog?.type === "delete" && (
        <DeleteSavingsGoalModal goal={dialog.goal} onClose={closeDialog} onConfirm={() => remove(dialog.goal.id)} />
      )}
    </div>
  );
};

export default SavingsGoalsPage;
