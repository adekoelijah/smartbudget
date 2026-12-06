import {
  CalendarDays,
  Flag,
  History,
  Minus,
  Plus,
  Pause,
  Pencil,
  Play,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { memo } from "react";
import { Link } from "react-router-dom";

import { BUTTON } from "../../../../components/ui/buttonStyles";
import { formatSavingsCurrency } from "../../../../utils/smartSave/savingsFormatters";
import { FEASIBILITY_STYLES } from "./goalEngine";
import { PACE_STYLES } from "./goalProgress";
import ProgressRing from "./ProgressRing";
import {
  STATUS_STYLES,
  categoryLabel,
  describeTimeRemaining,
  formatTargetDate,
  getDaysRemaining,
  getGoalActions,
  neededPerMonth,
} from "./goalView";
import { getMoneyActions } from "./ledgerForm";

const RING_COLORS = Object.freeze({
  active: "stroke-blue-600",
  completed: "stroke-emerald-500",
  paused: "stroke-amber-500",
  cancelled: "stroke-slate-400",
  expired: "stroke-red-500",
});

const getUrgencyClassName = (days) => {
  if (days < 0) return "bg-red-50 text-red-700";
  if (days <= 30) return "bg-amber-50 text-amber-800";
  return "bg-slate-100 text-slate-700";
};

const Chip = ({ icon, children, className }) => {
  const Icon = icon;

  return (
    <li className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${className}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {children}
    </li>
  );
};

const ActionButton = ({ icon, label, goalName, onClick, disabled, hoverClassName }) => {
  const Icon = icon;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={`${label} ${goalName}`}
      className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 transition focus-visible:outline-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50 ${hoverClassName}`}
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
      {label}
    </button>
  );
};

// `row` is the goal's place in the plan: how it is pacing and whether it is affordable.
const GoalCard = ({ goal, row, isBusy, onEdit, onDelete, onPause, onResume, onMoney }) => {
  const { name, description, currency, status, progress, targetDate } = goal;
  const style = (status === "active" && row?.pace && PACE_STYLES[row.pace]) || STATUS_STYLES[status] || STATUS_STYLES.active;
  const fit = row && row.analysis.status !== "unknown" ? FEASIBILITY_STYLES[row.analysis.status] : null;
  const actions = getGoalActions(status);
  const moneyActions = getMoneyActions(goal);
  const daysRemaining = status === "completed" ? null : getDaysRemaining(targetDate);
  const title = name || "Savings goal";
  const money = (value) => formatSavingsCurrency(value, currency);
  const monthly = neededPerMonth(goal);
  const isUrgent = goal.priority === "high" || goal.priority === "critical";

  return (
    <article
      aria-busy={isBusy}
      className={`flex h-full flex-col rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-slate-300 hover:shadow-md ${isBusy ? "opacity-70" : ""}`}
    >
      <div className="flex flex-1 flex-col gap-5 p-5">
        <div className="flex items-start gap-4">
          <ProgressRing
            value={progress}
            label={`${title} progress`}
            className="h-16 w-16"
            trackClassName="stroke-slate-100"
            barClassName={RING_COLORS[status] ?? RING_COLORS.active}
            textClassName="text-sm text-slate-900"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <h3 className="truncate text-base font-bold text-slate-950" title={title}>
                {title}
              </h3>
              <span className={`shrink-0 rounded-full border px-2 py-0.5 text-xs font-semibold ${style.className}`}>
                {style.label}
              </span>
            </div>
            <p className="mt-1 text-xs font-medium text-slate-500">{categoryLabel(goal.category)}</p>
            {description && <p className="mt-1 line-clamp-2 text-sm leading-5 text-slate-500">{description}</p>}
          </div>
        </div>

        <div>
          <p className="break-words text-2xl font-extrabold tracking-tight text-slate-950">
            {money(goal.currentAmount)}
          </p>
          <p className="mt-0.5 break-words text-sm text-slate-500">
            saved of <span className="font-semibold text-slate-700">{money(goal.targetAmount)}</span>
            {goal.remainingAmount > 0 && <> · {money(goal.remainingAmount)} to go</>}
          </p>
        </div>

        {monthly !== null && (
          <p className="break-words rounded-xl bg-blue-50 px-3 py-2 text-sm text-blue-900">
            <strong>{money(monthly)}</strong> a month to finish on time
            {goal.plannedAmount > 0 && goal.frequency === "monthly" && <> · you plan {money(goal.plannedAmount)}</>}
            {fit && <> · {fit.label.toLowerCase()} for you</>}
          </p>
        )}

        <ul className="mt-auto flex flex-wrap gap-2">
          <Chip icon={CalendarDays} className="bg-slate-100 text-slate-700">
            {formatTargetDate(targetDate)}
          </Chip>
          {daysRemaining !== null && (
            <li className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${getUrgencyClassName(daysRemaining)}`}>
              {daysRemaining > 0
                ? `${describeTimeRemaining(daysRemaining)} left`
                : describeTimeRemaining(daysRemaining)}
            </li>
          )}
          {isUrgent && (
            <Chip icon={Flag} className="bg-orange-50 text-orange-800">
              {goal.priority === "critical" ? "Critical" : "High"} priority
            </Chip>
          )}
        </ul>
      </div>

      <div className="px-5 pb-2">
        <Link
          to={`/app/smart-save/goals/${goal.id}`}
          aria-label={`View plan and advice for ${title}`}
          className="inline-flex min-h-10 items-center text-sm font-semibold text-blue-700 hover:underline"
        >
          View plan &amp; advice →
        </Link>
      </div>

      <div className="flex flex-wrap gap-2 px-5 pb-4">
        {moneyActions.canDeposit && (
          <button type="button" disabled={isBusy} onClick={() => onMoney("deposit", goal)} aria-label={`Add money to ${title}`} className={BUTTON.primary}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add money
          </button>
        )}
        {moneyActions.canWithdraw && (
          <button type="button" disabled={isBusy} onClick={() => onMoney("withdrawal", goal)} aria-label={`Withdraw from ${title}`} className={BUTTON.secondary}>
            <Minus className="h-4 w-4" aria-hidden="true" />
            Withdraw
          </button>
        )}
        <button type="button" onClick={() => onMoney("history", goal)} aria-label={`History of ${title}`} className={BUTTON.secondary}>
          <History className="h-4 w-4" aria-hidden="true" />
          History
        </button>
      </div>

      <footer className="flex flex-wrap items-center gap-1 border-t border-slate-100 px-3 py-2">
        {actions.canEdit && (
          <ActionButton
            icon={Pencil}
            label="Edit"
            goalName={title}
            disabled={isBusy}
            onClick={() => onEdit(goal)}
            hoverClassName="hover:bg-blue-50 hover:text-blue-700"
          />
        )}
        {actions.canPause && (
          <ActionButton
            icon={Pause}
            label="Pause"
            goalName={title}
            disabled={isBusy}
            onClick={() => onPause(goal)}
            hoverClassName="hover:bg-amber-50 hover:text-amber-800"
          />
        )}
        {actions.canResume && (
          <ActionButton
            icon={Play}
            label="Resume"
            goalName={title}
            disabled={isBusy}
            onClick={() => onResume(goal)}
            hoverClassName="hover:bg-emerald-50 hover:text-emerald-700"
          />
        )}
        {actions.canDelete && (
          <ActionButton
            icon={Trash2}
            label="Delete"
            goalName={title}
            disabled={isBusy}
            onClick={() => onDelete(goal)}
            hoverClassName="hover:bg-red-50 hover:text-red-700"
          />
        )}
        {status === "active" && (
          <Link
            to={`/app/smart-save/forecast?goal=${goal.id}`}
            aria-label={`Forecast ${title}`}
            className="ml-auto inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50"
          >
            <TrendingUp className="h-4 w-4" aria-hidden="true" />
            Forecast
          </Link>
        )}
      </footer>
    </article>
  );
};

export default memo(GoalCard);
