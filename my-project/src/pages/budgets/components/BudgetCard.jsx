import { AlertTriangle, CheckCircle2, OctagonAlert, Pencil, Trash2 } from "lucide-react";
import { useId } from "react";

import { BUTTON } from "../../../components/ui/buttonStyles";
import { formatDay } from "../../dashboard/dashboardView";
import { naira } from "../../../utils/naira";
import { categoryOf, dailyAllowance } from "../budgetView";
import BudgetBar from "./BudgetBar";

const TONES = {
  safe: { icon: CheckCircle2, badge: "bg-emerald-50 text-emerald-800", bar: "bg-emerald-600" },
  warning: { icon: AlertTriangle, badge: "bg-amber-50 text-amber-800", bar: "bg-amber-500" },
  critical: { icon: OctagonAlert, badge: "bg-red-50 text-red-800", bar: "bg-red-600" },
};
const SHOWN = 5;

const Expenses = ({ items }) => {
  if (items.length === 0) return <p className="py-2.5 text-sm text-slate-500">No expenses in this category yet this month.</p>;

  return (
    <details>
      <summary className="min-h-10 cursor-pointer rounded-lg py-2.5 text-sm font-bold text-blue-700 focus-visible:outline-2 focus-visible:outline-blue-600">
        {items.length} {items.length === 1 ? "expense" : "expenses"} this month
      </summary>
      <ul className="divide-y divide-slate-100">
        {items.slice(0, SHOWN).map((item) => (
          <li key={item.id} className="flex items-baseline justify-between gap-3 py-2 text-sm">
            <span className="min-w-0">
              <span className="block truncate font-medium text-slate-800">{item.title}</span>
              <span className="text-xs text-slate-500">{formatDay(item.day)}</span>
            </span>
            <span className="shrink-0 font-semibold tabular-nums text-slate-950">{naira(item.amount)}</span>
          </li>
        ))}
      </ul>
      {items.length > SHOWN && <p className="mt-1 text-xs text-slate-500">Showing the latest {SHOWN}.</p>}
    </details>
  );
};

// `expenses` is undefined while transactions are not available.
const BudgetCard = ({ budget, expenses, pace, onEdit, onDelete }) => {
  const id = useId();
  const { icon: Icon, badge, bar } = TONES[budget.status];
  const category = categoryOf(budget);

  return (
    <article aria-labelledby={id} className="flex min-w-0 flex-col rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h3 id={id} className="break-words text-lg font-bold text-slate-950">{budget.name}</h3>
          <p className="break-words text-xs text-slate-500">Counts expenses saved as “{category}”</p>
        </div>
        <p className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${badge}`}>
          <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {budget.label}
        </p>
      </div>

      <p className="mt-4 break-words text-2xl font-extrabold tracking-tight tabular-nums text-slate-950">{naira(budget.spent)}</p>
      <p className="text-sm text-slate-500">
        spent of {naira(budget.limit)}
        {budget.limit > 0 && ` · ${budget.shownPercent}%`}
      </p>

      <div className="mt-3">
        <BudgetBar label={`${budget.name} budget used`} percent={budget.over ? 100 : budget.percent} today={pace.elapsed} tone={bar} />
      </div>

      <p className={`mt-2 text-sm font-bold ${budget.over ? "text-red-700" : "text-slate-800"}`}>
        {budget.over ? `${naira(-budget.remaining)} over the limit` : `${naira(budget.remaining)} left`}
      </p>
      <p className="text-xs text-slate-500">
        {budget.remaining > 0
          ? `About ${naira(dailyAllowance(budget.remaining, pace.left))} a day for ${pace.left} ${pace.left === 1 ? "day" : "days"}`
          : "Nothing more is available this month"}
      </p>

      <div className="mt-2">{expenses && <Expenses items={expenses} />}</div>

      <div className="mt-auto flex flex-wrap gap-2 border-t border-slate-100 pt-4">
        <button type="button" onClick={() => onEdit(budget)} className={BUTTON.secondary}>
          <Pencil className="h-4 w-4" aria-hidden="true" />
          Edit<span className="sr-only"> {budget.name}</span>
        </button>
        <button type="button" onClick={() => onDelete(budget)} className={BUTTON.danger}>
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          Delete<span className="sr-only"> {budget.name}</span>
        </button>
      </div>
    </article>
  );
};

export default BudgetCard;
