import { useState } from "react";

import { BUTTON } from "../../../../components/ui/buttonStyles";
import { Panel } from "../../../../components/ui/Panel";
import { naira } from "../../../../utils/naira";
import { categoryChoices } from "../../../transactions/transactionForm";
import { SHOW, dayName } from "./statementView";

const PAGE = 25;
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

const Row = ({ row, onEdit, disabled }) => (
  <li className={`flex flex-wrap items-center gap-x-3 gap-y-2 py-3 ${row.included ? "" : "opacity-60"}`}>
    <label className="flex min-h-10 min-w-0 flex-1 basis-60 cursor-pointer items-center gap-3">
      <input type="checkbox" checked={row.included} disabled={disabled} onChange={(event) => onEdit(row.id, { included: event.target.checked })} className={`h-5 w-5 shrink-0 accent-blue-600 ${FOCUS}`} />
      <span className="min-w-0">
        <span className="block break-words text-sm font-semibold text-slate-950">{row.title}</span>
        <span className="block text-xs text-slate-500">
          {dayName(row.date)}{row.balanceMismatch && " · Does not match the balance"}{row.alreadyRecorded && " · Already recorded"}{!row.included && " · Left out"}
        </span>
      </span>
    </label>
    <select
      aria-label={`Category for ${row.title}, ${dayName(row.date)}`}
      value={row.category}
      // The saved record is edited on the transactions page.
      disabled={disabled || row.alreadyRecorded}
      onChange={(event) => onEdit(row.id, { category: event.target.value })}
      className={`min-h-10 w-36 rounded-xl border border-slate-300 bg-white px-2 text-sm text-slate-700 disabled:bg-slate-50 ${FOCUS}`}
    >
      {categoryChoices(row.type, row.category).map((name) => <option key={name}>{name}</option>)}
    </select>
    <p className="ml-auto w-36 text-right text-sm font-bold tabular-nums text-slate-950">
      {row.type === "income" ? "+" : "−"}{naira(row.amount)}
    </p>
  </li>
);

const ReviewRows = ({ rows, show, onShow, onEdit, disabled }) => {
  const [limit, setLimit] = useState(PAGE);
  const visible = rows.filter(show.test);

  return (
    <Panel title="Check the transactions" description="Untick transfers between your own accounts, or anything that is not really income or spending. The figures update as you go.">
      <div role="group" aria-label="Filter transactions" className="mt-4 flex flex-wrap gap-2">
        {SHOW.filter((option) => !option.optional || rows.some(option.test)).map((option) => (
          <button
            key={option.id}
            type="button"
            aria-pressed={show.id === option.id}
            onClick={() => {
              setLimit(PAGE);
              onShow(option.id);
            }}
            className={`min-h-10 rounded-full px-4 text-sm font-semibold ${FOCUS} ${show.id === option.id ? "bg-slate-950 text-white" : "border border-slate-200 text-slate-600 hover:bg-slate-100"}`}
          >
            {option.label} ({rows.filter(option.test).length})
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p role="status" className="mt-4 rounded-2xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">No transactions in this view.</p>
      ) : (
        <ul className="mt-2 divide-y divide-slate-100">
          {visible.slice(0, limit).map((row) => <Row key={row.id} row={row} onEdit={onEdit} disabled={disabled} />)}
        </ul>
      )}
      {visible.length > limit && (
        <button type="button" onClick={() => setLimit(limit + PAGE * 2)} className={`${BUTTON.secondary} mt-3 self-center`}>
          Show more ({visible.length - limit} left)
        </button>
      )}
    </Panel>
  );
};

export default ReviewRows;
