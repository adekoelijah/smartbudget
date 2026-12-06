import { History, Minus, Pause, Pencil, Play, Plus, Trash2, TrendingUp } from "lucide-react";
import { memo } from "react";
import { Link } from "react-router-dom";

import { BUTTON } from "../../../../components/ui/buttonStyles";
import ActionMenu from "./ActionMenu";
import { FEASIBILITY_STYLES } from "./goalEngine";
import { PACE_STYLES } from "./goalProgress";
import {
  STATUS_STYLES,
  categoryLabel,
  describeTimeRemaining,
  formatTargetDate,
  getDaysRemaining,
  getGoalActions,
  makeMoney,
  neededPerMonth,
} from "./goalView";
import { getMoneyActions } from "./ledgerForm";
import ProgressRing from "./ProgressRing";

const RING_COLORS = Object.freeze({
  active: "stroke-blue-600",
  completed: "stroke-emerald-500",
  paused: "stroke-amber-500",
  cancelled: "stroke-slate-400",
  expired: "stroke-red-500",
});

const urgencyClass = (days) => (days < 0 ? "text-red-700" : days <= 30 ? "text-amber-700" : "text-slate-600");

// `row` is the goal's place in the plan: how it is pacing and whether it is affordable.
// The main actions are on the card; the rest are in the menu.
const GoalCard = ({ goal, row, isBusy, onEdit, onDelete, onPause, onResume, onMoney }) => {
  const { name, currency, status, progress, targetDate } = goal;
  const title = name || "Savings goal";
  const badge = (status === "active" && row?.pace && PACE_STYLES[row.pace]) || STATUS_STYLES[status] || STATUS_STYLES.active;
  const fit = row && row.analysis.status !== "unknown" ? FEASIBILITY_STYLES[row.analysis.status] : null;
  const actions = getGoalActions(status);
  const money = makeMoney(currency);
  const moneyActions = getMoneyActions(goal);
  const days = status === "completed" ? null : getDaysRemaining(targetDate);
  const monthly = neededPerMonth(goal);
  const priority = goal.priority[0].toUpperCase() + goal.priority.slice(1);

  const menu = [
    moneyActions.canWithdraw && { label: "Withdraw", icon: Minus, onClick: () => onMoney("withdrawal", goal) },
    { label: "History", icon: History, onClick: () => onMoney("history", goal) },
    status === "active" && { label: "Forecast", icon: TrendingUp, to: `/app/smart-save/forecast?goal=${goal.id}` },
    actions.canEdit && { label: "Edit goal", icon: Pencil, onClick: () => onEdit(goal) },
    actions.canPause && { label: "Pause", icon: Pause, onClick: () => onPause(goal) },
    actions.canResume && { label: "Resume", icon: Play, onClick: () => onResume(goal) },
    actions.canDelete && { label: "Delete", icon: Trash2, onClick: () => onDelete(goal), danger: true },
  ];

  return (
    <article
      aria-busy={isBusy}
      className={`flex h-full flex-col rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300 hover:shadow-md ${isBusy ? "opacity-70" : ""}`}
    >
      <div className="flex items-start gap-4">
        <ProgressRing
          value={progress}
          label={`${title} progress`}
          className="h-14 w-14 shrink-0"
          trackClassName="stroke-slate-100"
          barClassName={RING_COLORS[status] ?? RING_COLORS.active}
          textClassName="text-xs text-slate-900"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="min-w-0 truncate text-base font-bold text-slate-950" title={title}>
              {title}
            </h3>
            <span className={`shrink-0 rounded-full border px-2 py-0.5 text-xs font-semibold ${badge.className}`}>{badge.label}</span>
          </div>
          <p className="mt-0.5 truncate text-xs text-slate-500">
            {categoryLabel(goal.category)} · {priority} priority
          </p>
        </div>
      </div>

      <p className="mt-5 break-words text-2xl font-bold tracking-tight text-slate-950">
        {money(goal.currentAmount)}
        <span className="ml-1.5 text-sm font-medium text-slate-500">of {money(goal.targetAmount)}</span>
      </p>
      <p className="mt-0.5 text-sm text-slate-500">{goal.remainingAmount > 0 ? `${money(goal.remainingAmount)} to go` : "Target reached"}</p>

      <dl className="mt-4 divide-y divide-slate-100 rounded-2xl bg-slate-50 px-4 text-sm">
        {monthly !== null && (
          <div className="flex items-center justify-between gap-3 py-2.5">
            <dt className="text-slate-500">Needed each month</dt>
            <dd className="flex flex-wrap items-center justify-end gap-x-2 gap-y-1 text-right">
              <strong className="text-slate-950">{money(monthly)}</strong>
              {fit && <span className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${fit.className}`}>{fit.label}</span>}
            </dd>
          </div>
        )}
        <div className="flex items-center justify-between gap-3 py-2.5">
          <dt className="text-slate-500">Target date</dt>
          <dd className="text-right font-semibold text-slate-950">
            {formatTargetDate(targetDate)}
            {days !== null && (
              <span className={`ml-2 text-xs font-semibold ${urgencyClass(days)}`}>
                {days > 0 ? `${describeTimeRemaining(days)} left` : describeTimeRemaining(days)}
              </span>
            )}
          </dd>
        </div>
      </dl>

      <div className="mt-auto flex items-center gap-2 pt-5">
        <Link to={`/app/smart-save/goals/${goal.id}`} aria-label={`View plan and advice for ${title}`} className={`${BUTTON.secondary} flex-1`}>
          View plan
        </Link>
        {moneyActions.canDeposit && (
          <button type="button" disabled={isBusy} onClick={() => onMoney("deposit", goal)} aria-label={`Add money to ${title}`} className={`${BUTTON.primary} flex-1`}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add money
          </button>
        )}
        <ActionMenu label={`More actions for ${title}`} items={menu} disabled={isBusy} />
      </div>
    </article>
  );
};

export default memo(GoalCard);
