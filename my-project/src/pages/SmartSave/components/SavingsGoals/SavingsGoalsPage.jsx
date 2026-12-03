import { useCallback, useMemo, useState } from "react";

import useSavingsGoals from "../../../../hooks/useSavingsGoals";

import CreateSavingsGoalModal from "./CreateSavingsGoalModal";
import DeleteSavingsGoalModal from "./DeleteSavingsGoalModal";
import EditSavingsGoalModal from "./EditSavingsGoalModal";
import GoalCard from "./GoalCard";
import {
  ErrorBanner,
  GoalsEmptyState,
  GoalsHeader,
  GoalsMetrics,
  GoalsSkeleton,
} from "./GoalsPageSections";
import { summarizeGoals } from "./goalView";

// The API caps a page at 100. Must be a stable reference.
const GOAL_FILTERS = Object.freeze({ limit: 100 });

const SavingsGoalsPage = ({ onGoalSelect }) => {
  const {
    goals,
    loading,
    refreshing,
    error: loadError,
    refresh,
    createGoal,
    updateGoal,
    deleteGoal,
    pauseGoal,
    resumeGoal,
  } = useSavingsGoals(GOAL_FILTERS);

  // At most one dialog is open: { type: "create" | "edit" | "delete", goal? }
  const [dialog, setDialog] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);
  const [actionError, setActionError] = useState("");
  const [busyGoalId, setBusyGoalId] = useState(null);

  const summary = useMemo(() => summarizeGoals(goals), [goals]);

  const openDialog = useCallback((type, goal) => {
    setActionError("");
    setDeleteError(null);
    setDialog({ type, goal });
  }, []);

  const closeDialog = useCallback(() => setDialog(null), []);
  const openCreate = useCallback(() => openDialog("create"), [openDialog]);
  const openEdit = useCallback((goal) => openDialog("edit", goal), [openDialog]);
  const openDelete = useCallback((goal) => openDialog("delete", goal), [openDialog]);

  // Rejections propagate so the open modal can show them next to the form.
  const submitAndClose = async (mutate) => {
    setIsSubmitting(true);

    try {
      await mutate();
      setDialog(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreate = (payload) => submitAndClose(() => createGoal(payload));

  const handleUpdate = (payload) => submitAndClose(() => updateGoal(dialog.goal.id, payload));

  // The delete modal displays errors it is given instead of catching its own.
  const handleDelete = async () => {
    setDeleteError(null);

    try {
      await submitAndClose(() => deleteGoal(dialog.goal.id));
    } catch (error) {
      setDeleteError(error);
    }
  };

  const changeStatus = useCallback(async (goal, mutate) => {
    setActionError("");
    setBusyGoalId(goal.id);

    try {
      await mutate(goal.id);
    } catch (error) {
      setActionError(error.message);
    } finally {
      setBusyGoalId(null);
    }
  }, []);

  const handlePause = useCallback((goal) => changeStatus(goal, pauseGoal), [changeStatus, pauseGoal]);
  const handleResume = useCallback(
    (goal) => changeStatus(goal, resumeGoal),
    [changeStatus, resumeGoal]
  );

  const handleRefresh = useCallback(() => {
    setActionError("");
    // The hook records the failure in `error`, which is rendered below.
    refresh().catch(() => {});
  }, [refresh]);

  const hasGoals = goals.length > 0;

  const renderGoals = () => {
    if (loading && !hasGoals) return <GoalsSkeleton />;
    if (!hasGoals) return loadError ? null : <GoalsEmptyState onCreate={openCreate} />;

    return (
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {goals.map((goal) => (
          <GoalCard
            key={goal.id}
            goal={goal}
            isBusy={busyGoalId === goal.id}
            onView={onGoalSelect}
            onEdit={openEdit}
            onDelete={openDelete}
            onPause={handlePause}
            onResume={handleResume}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="min-h-full bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <GoalsHeader
          isRefreshing={loading || refreshing}
          onRefresh={handleRefresh}
          onCreate={openCreate}
        />

        {/* Totals would read as real zeros before the first successful load. */}
        {hasGoals && <GoalsMetrics summary={summary} />}

        {actionError && <ErrorBanner title="Action could not be completed" message={actionError} />}

        {loadError && (
          <ErrorBanner
            title="Unable to load savings goals"
            message={loadError.message}
            onRetry={handleRefresh}
          />
        )}

        <section aria-labelledby="savings-goals-heading" className="mt-8">
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 id="savings-goals-heading" className="text-xl font-extrabold tracking-tight text-slate-950">
                Your savings goals
              </h2>
              <p className="mt-1 text-sm text-slate-500">A clear view of where your savings stand.</p>
            </div>
            {hasGoals && (
              <p className="text-sm font-medium text-slate-500">
                {goals.length} {goals.length === 1 ? "goal" : "goals"}
              </p>
            )}
          </div>

          {renderGoals()}
        </section>
      </div>

      {/* Modals mount only while open, so each opening starts with fresh state. */}
      {dialog?.type === "create" && (
        <CreateSavingsGoalModal open onClose={closeDialog} onSubmit={handleCreate} loading={isSubmitting} />
      )}

      {dialog?.type === "edit" && (
        <EditSavingsGoalModal
          open
          goal={dialog.goal}
          onClose={closeDialog}
          onSubmit={handleUpdate}
          saving={isSubmitting}
        />
      )}

      {dialog?.type === "delete" && (
        <DeleteSavingsGoalModal
          open
          goal={dialog.goal}
          error={deleteError}
          onClose={closeDialog}
          onConfirm={handleDelete}
          loading={isSubmitting}
        />
      )}
    </div>
  );
};

export default SavingsGoalsPage;
