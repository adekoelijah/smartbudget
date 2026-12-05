import { Plus } from "lucide-react";

import { BUTTON } from "../../../components/ui/buttonStyles";
import { Panel } from "../../../components/ui/Panel";
import { naira } from "../../../utils/naira";

const SHOWN = 6;

const Unbudgeted = ({ groups, onCreate }) => (
  <Panel title="Spending without a budget" description="Expenses this month that no budget counts.">
    <ul className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(min(100%,20rem),1fr))] gap-x-8">
      {groups.slice(0, SHOWN).map((group) => (
        <li key={group.key} className="flex items-center justify-between gap-3 border-b border-slate-100 py-3">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-bold text-slate-950">{group.category}</h3>
            <p className="text-xs tabular-nums text-slate-500">
              {naira(group.amount)} · {group.count} {group.count === 1 ? "expense" : "expenses"}
            </p>
          </div>
          <button type="button" onClick={() => onCreate(group.category)} className={`${BUTTON.secondary} shrink-0`}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Set limit<span className="sr-only"> for {group.category}</span>
          </button>
        </li>
      ))}
    </ul>
    {groups.length > SHOWN && (
      <p className="mt-3 text-xs text-slate-500">Showing the {SHOWN} largest of {groups.length} categories.</p>
    )}
  </Panel>
);

export default Unbudgeted;
