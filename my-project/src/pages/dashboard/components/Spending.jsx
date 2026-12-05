import { Panel } from "../../../components/ui/Panel";
import { naira } from "../../../utils/naira";

const Spending = ({ categories }) => (
  <Panel title="Where money went" description="Expenses by category for this period." link={{ to: "/app/reports", label: "Reports" }}>
    {categories.length === 0 ? (
      <p className="mt-4 text-sm text-slate-500">No expenses recorded in this period.</p>
    ) : (
      <ul className="mt-4 space-y-4">
        {categories.map((category) => (
          <li key={category.name}>
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="min-w-0 break-words text-sm font-bold text-slate-950">
                {category.name}
                <span className="ml-2 text-xs font-medium text-slate-500">
                  {category.count} {category.count === 1 ? "entry" : "entries"}
                </span>
              </h3>
              <p className="text-sm font-bold tabular-nums text-slate-950">{naira(category.amount)}</p>
            </div>
            <div className="mt-2 flex items-center gap-3">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
                <div className="h-full rounded-full bg-orange-600" style={{ width: `${category.share}%` }} />
              </div>
              <span className="w-10 text-right text-xs tabular-nums text-slate-500">{Math.round(category.share)}%</span>
            </div>
          </li>
        ))}
      </ul>
    )}
  </Panel>
);

export default Spending;
