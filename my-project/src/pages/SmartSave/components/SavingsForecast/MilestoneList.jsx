import { CheckCircle2, Circle } from "lucide-react";

import { formatDay } from "./forecast";

// When each quarter of the target is reached at the chosen amount.
const MilestoneList = ({ items, money }) => (
  <section aria-labelledby="milestones-title" className="mt-6">
    <h3 id="milestones-title" className="text-sm font-bold text-slate-950">
      Milestones at this amount
    </h3>
    <ol className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
      {items.map(({ percent, amount, reached, day }) => (
        <li key={percent} className="rounded-2xl border border-slate-200 bg-white p-3">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            {reached ? <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" /> : <Circle className="h-4 w-4 text-slate-300" aria-hidden="true" />}
            {percent}% · {money(amount)}
          </p>
          <p className="mt-1 text-sm font-bold text-slate-950">
            {reached ? "Reached" : day ? formatDay(day, { month: "short", year: "numeric" }) : "Not at this amount"}
          </p>
        </li>
      ))}
    </ol>
  </section>
);

export default MilestoneList;
