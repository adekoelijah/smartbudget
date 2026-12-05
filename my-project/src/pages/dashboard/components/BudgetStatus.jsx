import { Link } from "react-router-dom";

import { BUTTON } from "../../../components/ui/buttonStyles";
import { Panel, SectionError } from "../../../components/ui/Panel";
import { budgetOverview } from "../../budgets/budgetView";
import { naira } from "../../../utils/naira";

const TONES = {
  safe: { bar: "bg-emerald-600", text: "text-emerald-700" },
  warning: { bar: "bg-amber-500", text: "text-amber-700" },
  critical: { bar: "bg-red-600", text: "text-red-700" },
};
const SHOWN = 4;

const Budgets = ({ overview }) => {
  if (overview.items.length === 0) {
    return (
      <div className="mt-4">
        <p className="text-sm leading-6 text-slate-500">Set a monthly limit for a category and see how much of it is left.</p>
        <Link to="/app/budgets" className={`${BUTTON.secondary} mt-3`}>Create a budget</Link>
      </div>
    );
  }

  return (
    <>
      <p className="mt-3 text-sm text-slate-600">
        <strong className="text-slate-950">{naira(overview.spent)}</strong> spent of {naira(overview.limit)}
        {overview.over > 0 && <span className="font-semibold text-red-700"> · {overview.over} over budget</span>}
      </p>
      <ul className="mt-4 space-y-4">
        {overview.items.slice(0, SHOWN).map((budget) => {
          const tone = TONES[budget.status];
          const percent = budget.over ? 100 : Math.floor(budget.percent);

          return (
            <li key={budget._id}>
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="min-w-0 break-words text-sm font-bold text-slate-950">{budget.name}</h3>
                <span className={`shrink-0 text-xs font-bold ${tone.text}`}>
                  {budget.label}{budget.limit > 0 && ` · ${budget.shownPercent}%`}
                </span>
              </div>
              <div
                role="progressbar"
                aria-label={`${budget.name} budget used`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percent}
                className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"
              >
                <div className={`h-full rounded-full ${tone.bar}`} style={{ width: `${percent}%` }} />
              </div>
              <p className="mt-1.5 text-xs tabular-nums text-slate-500">
                {budget.remaining < 0 ? `${naira(-budget.remaining)} over` : `${naira(budget.remaining)} left`} of {naira(budget.limit)}
              </p>
            </li>
          );
        })}
      </ul>
      {overview.items.length > SHOWN && (
        <p className="mt-3 text-xs text-slate-500">Showing the {SHOWN} most used of {overview.items.length}.</p>
      )}
    </>
  );
};

// Budgets are always the current month, whatever period the page is showing.
const BudgetStatus = ({ section, onRetry }) => (
  <Panel title="Budgets this month" link={{ to: "/app/budgets", label: "Manage" }}>
    <SectionError section={section} onRetry={onRetry} />
    {section.data && <Budgets overview={budgetOverview(section.data.items)} />}
    {!section.data && !section.error && <p role="status" className="mt-3 text-sm text-slate-500">Loading budgets…</p>}
  </Panel>
);

export default BudgetStatus;
