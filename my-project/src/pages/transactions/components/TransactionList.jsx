import { ArrowDownLeft, ArrowUpRight, Pencil, Trash2 } from "lucide-react";

import { naira } from "../../../utils/naira";
import { formatDay } from "../../dashboard/dashboardView";
import { groupByDay, signedTotal } from "../transactionsView";

const ICON_BUTTON =
  "flex h-10 w-10 items-center justify-center rounded-xl focus-visible:outline-2 focus-visible:outline-blue-600";

const signed = (value) => `${value < 0 ? "−" : "+"}${naira(Math.abs(value))}`;

const Row = ({ item, showDay, onEdit, onDelete }) => {
  const income = item.type === "income";
  const Icon = income ? ArrowDownLeft : ArrowUpRight;

  return (
    <li className="@container px-4 py-3 sm:px-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 @lg:flex-nowrap">
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${income ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="break-words text-sm font-bold text-slate-950">{item.title}</p>
          <p className="break-words text-xs text-slate-500">
            <span className="capitalize">{item.category}</span>
            {showDay && ` · ${formatDay(item.day)}`}
          </p>
          {item.note && <p className="mt-0.5 line-clamp-2 break-words text-xs text-slate-500">{item.note}</p>}
        </div>
        <p className={`shrink-0 text-right text-sm font-extrabold tabular-nums ${income ? "text-emerald-700" : "text-slate-950"}`}>
          <span className="sr-only">{income ? "Income" : "Expense"} </span>
          {signed(income ? item.amount : -item.amount)}
        </p>
        <div className="flex w-full justify-end gap-1 @lg:w-auto">
          <button type="button" onClick={() => onEdit(item)} aria-label={`Edit ${item.title}`} className={`${ICON_BUTTON} text-slate-500 hover:bg-slate-100 hover:text-slate-900`}>
            <Pencil className="h-4 w-4" aria-hidden="true" />
          </button>
          <button type="button" onClick={() => onDelete(item)} aria-label={`Delete ${item.title}`} className={`${ICON_BUTTON} text-slate-500 hover:bg-red-50 hover:text-red-700`}>
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </li>
  );
};

// `all` is every matching record, so a day split across pages still shows its full net.
const TransactionList = ({ items, all, grouped, today, onEdit, onDelete }) => {
  const rows = (list, showDay) => (
    <ul className="divide-y divide-slate-100">
      {list.map((item) => <Row key={item.id} item={item} showDay={showDay} onEdit={onEdit} onDelete={onDelete} />)}
    </ul>
  );

  if (!grouped) return rows(items, true);

  return groupByDay(items, today).map((group) => (
    <section key={group.day || "none"} aria-label={group.label}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 border-y border-slate-100 bg-slate-50 px-4 py-2 sm:px-5">
        <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600">{group.label}</h3>
        <p className="text-xs tabular-nums text-slate-500">Net {signed(signedTotal(all.filter((item) => item.day === group.day)))}</p>
      </div>
      {rows(group.items, false)}
    </section>
  ));
};

export default TransactionList;
