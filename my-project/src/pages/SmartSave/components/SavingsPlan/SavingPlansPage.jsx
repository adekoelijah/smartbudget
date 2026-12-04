import { AlertCircle, CalendarClock, Info, Plus, RefreshCw } from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";

import { BUTTON } from "../../../../components/ui/buttonStyles";
import useSavingPlans from "../../../../hooks/useSavingPlans";
import { formatSavingsCurrency } from "../../../../utils/smartSave/savingsFormatters";
import { localDay } from "../SavingsForecast/forecast";
import CancelPlanDialog from "./CancelPlanDialog";
import PlanCard from "./PlanCard";
import PlanFormDialog from "./PlanFormDialog";
import { resolveHandoff } from "./planForm";
import { VIEWS, goalsWithoutPlan, inView, readView, summarizePlans } from "./planView";

const Overview = ({ plans, today }) => {
  const { active, drafts, monthly, otherCurrencies, short } = summarizePlans(plans, today);

  return (
    <section aria-label="Plan summary" className="mt-6 flex flex-col gap-6 rounded-3xl bg-slate-950 p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-400">Planned each month</p>
        <p className="mt-1 break-words text-3xl font-extrabold tracking-tight text-white sm:text-4xl">{formatSavingsCurrency(monthly, "NGN")}</p>
        <p className="mt-1 text-sm text-slate-400">
          Across active naira plans{otherCurrencies > 0 && `; ${otherCurrencies} in other currencies not included`}.
        </p>
      </div>
      <dl className="grid grid-cols-3 gap-3 lg:w-96 lg:shrink-0">
        {[["Active", active], ["Falling short", short], ["Drafts", drafts]].map(([label, value]) => (
          <div key={label} className="flex min-w-0 flex-col justify-between rounded-2xl bg-white/5 p-4">
            <dt className="text-xs font-medium text-slate-400">{label}</dt>
            <dd className="mt-1 text-2xl font-bold text-white">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
};

const Filters = ({ plans, active, onChange }) => (
  <div role="group" aria-label="Filter plans" className="my-6 flex flex-wrap gap-2">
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
        {view.label} ({inView(plans, view).length})
      </button>
    ))}
  </div>
);

const Loading = () => (
  <div role="status" className="mt-6 animate-pulse">
    <span className="sr-only">Loading your saving plans</span>
    <div aria-hidden="true" className="h-36 rounded-3xl bg-slate-200" />
    <div aria-hidden="true" className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(min(100%,20rem),1fr))] gap-4">
      {[0, 1, 2].map((key) => <div key={key} className="h-80 rounded-3xl bg-slate-200" />)}
    </div>
  </div>
);

const ErrorBanner = ({ message, onRetry }) => (
  <div role="alert" className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
    <AlertCircle className="h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
    <p className="min-w-0 flex-1 text-sm text-red-800">{message}</p>
    {onRetry && <button type="button" onClick={onRetry} className={BUTTON.secondary}>Try again</button>}
  </div>
);

const Empty = ({ onCreate }) => (
  <section className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-blue-600">
      <CalendarClock className="h-7 w-7" aria-hidden="true" />
    </div>
    <h2 className="mt-5 text-xl font-bold text-slate-950">Make your first saving plan</h2>
    <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
      Pick a goal, choose an amount and how often. We will show whether it reaches your target date.
    </p>
    <button type="button" onClick={onCreate} className={`${BUTTON.primary} mt-6`}>
      <Plus className="h-4 w-4" aria-hidden="true" />
      Create a plan
    </button>
  </section>
);

const SavingPlansPage = () => {
  const { data, loading, loadError, busyId, reload, create, update, setStatus } = useSavingPlans();
  // The filter lives in the address bar, so reload and Back keep it.
  const [params, setParams] = useSearchParams();
  // At most one dialog is open: { type: "create" | "edit" | "cancel", plan?, prefill? }
  const [dialog, setDialog] = useState(null);
  const [handoffPending, setHandoffPending] = useState(() => params.has("goal"));
  const [actionError, setActionError] = useState("");
  // Fixed for the visit, so figures cannot shift between renders.
  const [today] = useState(() => localDay(new Date()));

  const view = readView(params);
  const show = (id) => setParams(id === VIEWS[0].id ? {} : { view: id });
  const openDialog = (type, plan) => {
    setActionError("");
    setDialog({ type, plan });
  };
  const closeDialog = () => {
    setDialog(null);
    // Forget a handed-over suggestion, so a reload does not reopen it.
    if (params.has("goal")) setParams(view.id === VIEWS[0].id ? {} : { view: view.id }, { replace: true });
  };

  // A suggestion from the strategies page opens its dialog once the plans are loaded.
  if (handoffPending && data) {
    setHandoffPending(false);
    setDialog(resolveHandoff(params, data));
  }

  const act = (plan, action) => {
    setActionError("");
    setStatus(plan.id, action).catch((error) => setActionError(error.message));
  };

  const renderContent = () => {
    if (!data) return loading ? <Loading /> : null;
    if (data.plans.length === 0) return <Empty onCreate={() => openDialog("create")} />;

    const visible = inView(data.plans, view);

    return (
      <>
        <Overview plans={data.plans} today={today} />
        <p className="mt-3 flex items-start gap-2 text-xs leading-5 text-slate-500">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          A plan records what you intend to save. It does not move money.
        </p>
        <Filters plans={data.plans} active={view.id} onChange={show} />

        {visible.length === 0 ? (
          <p role="status" className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            No plans in this view.
          </p>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,20rem),1fr))] gap-4">
            {visible.map((plan) => (
              <PlanCard
                key={plan.id}
                plan={plan}
                today={today}
                busy={busyId === plan.id}
                onAction={act}
                onEdit={(item) => openDialog("edit", item)}
                onCancel={(item) => openDialog("cancel", item)}
              />
            ))}
          </div>
        )}
      </>
    );
  };

  return (
    <div className="min-h-full bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">Saving plans</h1>
            <p className="mt-1 text-sm text-slate-500">Decide how much and how often, and see if it is enough.</p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={reload} disabled={loading} className={BUTTON.secondary}>
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
              Refresh
            </button>
            <button type="button" onClick={() => openDialog("create")} disabled={!data} className={BUTTON.primary}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              New plan
            </button>
          </div>
        </header>

        {actionError && <ErrorBanner message={actionError} />}
        {loadError && <ErrorBanner message={data ? `These plans may be out of date. ${loadError}` : loadError} onRetry={reload} />}
        {renderContent()}
      </div>

      {/* Dialogs mount only while open, so each opening starts fresh. */}
      {dialog?.type === "create" && (
        <PlanFormDialog goals={goalsWithoutPlan(data.goals, data.plans)} prefill={dialog.prefill} today={today} onClose={closeDialog} onSubmit={create} />
      )}
      {dialog?.type === "edit" && (
        <PlanFormDialog plan={dialog.plan} prefill={dialog.prefill} today={today} onClose={closeDialog} onSubmit={(changes) => update(dialog.plan.id, changes)} />
      )}
      {dialog?.type === "cancel" && (
        <CancelPlanDialog plan={dialog.plan} onClose={closeDialog} onConfirm={() => setStatus(dialog.plan.id, "cancel")} />
      )}
    </div>
  );
};

export default SavingPlansPage;
