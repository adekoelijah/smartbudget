import { AlertTriangle, CheckCircle2, Clock3, Info } from "lucide-react";
import { useId } from "react";

import { BUTTON } from "../../../../components/ui/buttonStyles";
import { formatSavingsCurrency } from "../../../../utils/smartSave/savingsFormatters";
import { formatDay } from "../SavingsForecast/forecast";
import { STATUS_META, assessPlan, describeSchedule, isOpen } from "./planView";

const PRIMARY_ACTION = Object.freeze({
  draft: { action: "activate", label: "Start plan", style: BUTTON.primary },
  active: { action: "pause", label: "Pause", style: BUTTON.secondary },
  paused: { action: "resume", label: "Resume", style: BUTTON.primary },
});

const Assessment = ({ assessment, money }) => {
  const { kind, required, shortfall, finishDay } = assessment;
  const finish = finishDay ? formatDay(finishDay, { month: "short", year: "numeric" }) : "";

  const { icon: Icon, tone, text } = {
    covers: { icon: CheckCircle2, tone: "bg-emerald-50 text-emerald-800", text: `Covers your target date. You would finish around ${finish}.` },
    short: { icon: Clock3, tone: "bg-amber-50 text-amber-900", text: `${money(shortfall)} a month short. Finishing on time needs ${money(required)} a month.` },
    overdue: { icon: AlertTriangle, tone: "bg-red-50 text-red-800", text: "The goal's target date has passed. Choose a new date on the goals page." },
    reached: { icon: CheckCircle2, tone: "bg-emerald-50 text-emerald-800", text: "This goal is fully saved." },
    unknown: { icon: Info, tone: "bg-slate-100 text-slate-700", text: "This schedule has no fixed monthly amount, so it cannot be checked against the date." },
    no_goal: { icon: AlertTriangle, tone: "bg-red-50 text-red-800", text: "The goal for this plan was deleted. You can cancel the plan." },
  }[kind];

  return (
    <p className={`mt-4 flex gap-2 rounded-2xl p-3.5 text-sm leading-6 ${tone}`}>
      <Icon className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="min-w-0 break-words">{text}</span>
    </p>
  );
};

const GoalProgress = ({ goal, money }) => {
  const percent = goal.target > 0 ? Math.min(100, Math.floor((goal.saved / goal.target) * 100)) : 0;

  return (
    <div className="mt-4">
      <div
        role="progressbar"
        aria-label={`${goal.name} progress`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="h-2.5 overflow-hidden rounded-full bg-slate-100"
      >
        <div className="h-full rounded-full bg-blue-600" style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-2 flex flex-wrap justify-between gap-x-3 text-xs text-slate-500">
        <span className="break-words">{money(goal.saved)} of {money(goal.target)} saved</span>
        <span>{percent}%</span>
      </p>
    </div>
  );
};

const PlanCard = ({ plan, today, busy, onAction, onEdit, onCancel }) => {
  const titleId = useId();
  const { goal } = plan;
  const status = STATUS_META[plan.status] ?? STATUS_META.draft;
  const money = (value) => formatSavingsCurrency(value, plan.currency);
  const open = isOpen(plan);
  const primary = goal ? PRIMARY_ACTION[plan.status] : undefined;
  const contribution = plan.amount ? money(plan.amount) : plan.percentage ? `${plan.percentage}% of income` : "No fixed amount";

  return (
    <article aria-labelledby={titleId} aria-busy={busy} className="flex min-w-0 flex-col rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={titleId} className="break-words text-lg font-bold text-slate-950">{plan.name}</h2>
          <p className="mt-0.5 break-words text-xs text-slate-500">For {goal?.name ?? "a deleted goal"}</p>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${status.badge}`}>{status.label}</span>
      </header>

      <p className="mt-4 break-words text-2xl font-extrabold tracking-tight text-slate-950">{contribution}</p>
      <p className="mt-0.5 text-sm text-slate-500">{describeSchedule(plan)}</p>

      {goal && <GoalProgress goal={goal} money={money} />}
      {open && <Assessment assessment={assessPlan(plan, today)} money={money} />}
      {plan.description && <p className="mt-3 break-words text-sm leading-6 text-slate-600">{plan.description}</p>}

      {open && (
        <div className="mt-auto flex flex-wrap gap-2 pt-5">
          {primary && (
            <button type="button" disabled={busy} onClick={() => onAction(plan, primary.action)} className={primary.style}>
              {busy ? "Working..." : primary.label}
              <span className="sr-only"> {plan.name}</span>
            </button>
          )}
          {goal && (
            <button type="button" disabled={busy} onClick={() => onEdit(plan)} className={BUTTON.secondary}>
              Edit<span className="sr-only"> {plan.name}</span>
            </button>
          )}
          <button type="button" disabled={busy} onClick={() => onCancel(plan)} className={`${BUTTON.danger} ml-auto`}>
            Cancel plan<span className="sr-only"> {plan.name}</span>
          </button>
        </div>
      )}
    </article>
  );
};

export default PlanCard;
