import { Panel } from "../../../components/ui/Panel";
import { naira } from "../../../utils/naira";
import { formatDay } from "../../dashboard/dashboardView";

const LargestExpenses = ({ items }) => (
  <Panel title="Largest expenses" description="The biggest single records in this period.">
    {items.length === 0 ? (
      <p className="mt-4 text-sm text-slate-500">No expenses recorded in this period.</p>
    ) : (
      <ol className="mt-2 divide-y divide-slate-100">
        {items.map((item) => (
          <li key={item.id} className="flex items-baseline justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="break-words text-sm font-bold text-slate-950">{item.title}</p>
              <p className="break-words text-xs text-slate-500">
                <span className="capitalize">{item.category}</span> · {formatDay(item.day)}
              </p>
            </div>
            <p className="shrink-0 text-sm font-bold tabular-nums text-slate-950">{naira(item.amount)}</p>
          </li>
        ))}
      </ol>
    )}
  </Panel>
);

export default LargestExpenses;
