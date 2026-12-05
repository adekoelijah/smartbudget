import { ArrowDownLeft, ArrowUpRight } from "lucide-react";

import { Panel } from "../../../components/ui/Panel";
import { formatDay } from "../dashboardView";
import { naira } from "../../../utils/naira";

const RecentTransactions = ({ items }) => (
  <Panel title="Recent transactions" link={{ to: "/app/transactions", label: "View and search all" }}>
    {items.length === 0 ? (
      <p className="mt-4 text-sm text-slate-500">No transactions in this period.</p>
    ) : (
      <ul className="mt-2 divide-y divide-slate-100">
        {items.map((item) => {
          const income = item.type === "income";
          const Icon = income ? ArrowDownLeft : ArrowUpRight;

          return (
            <li key={item.id} className="flex items-center gap-3 py-3.5">
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${income ? "bg-blue-50 text-blue-700" : "bg-orange-50 text-orange-700"}`}>
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-sm font-bold text-slate-950">{item.title}</h3>
                <p className="truncate text-xs text-slate-500">
                  <span className="capitalize">{item.category}</span> · {formatDay(item.day)}
                </p>
              </div>
              <p className={`shrink-0 text-right text-sm font-bold tabular-nums ${income ? "text-emerald-700" : "text-slate-950"}`}>
                <span className="sr-only">{income ? "Income" : "Expense"} </span>
                {income ? "+" : "−"}
                {naira(item.amount)}
              </p>
            </li>
          );
        })}
      </ul>
    )}
  </Panel>
);

export default RecentTransactions;
