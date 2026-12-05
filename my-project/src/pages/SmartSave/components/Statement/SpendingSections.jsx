import { ArrowDownLeft, ArrowUpRight } from "lucide-react";

import { Panel } from "../../../../components/ui/Panel";
import { naira } from "../../../../utils/naira";
import { dayName, describeChange } from "./statementView";

const LEVELS = {
  high: { label: "Good", badge: "bg-emerald-500/15 text-emerald-200" },
  medium: { label: "Fair", badge: "bg-amber-500/15 text-amber-200" },
  low: { label: "Rough", badge: "bg-orange-500/15 text-orange-200" },
};

export const SummaryBand = ({ analysis }) => {
  const { typical, totals, confidence, enough } = analysis;
  const figures = enough
    ? [["Money in", typical.income], ["Money out", typical.expense], ["Left over", typical.surplus], ["Moved to savings", typical.saved]]
    : [["Money in", totals.income], ["Money out", totals.expense], ["Moved to savings", totals.saved]];

  return (
    <section aria-label="Summary" className="mt-6 rounded-3xl bg-slate-950 p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-slate-300">{enough ? "A usual month" : "Totals for this period"}</h2>
        {confidence && (
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${LEVELS[confidence.level].badge}`}>
            {LEVELS[confidence.level].label} estimate
          </span>
        )}
      </div>
      <dl className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] gap-3">
        {figures.map(([label, value]) => (
          <div key={label} className="min-w-0 rounded-2xl bg-white/5 p-4">
            <dt className="text-xs font-medium text-slate-400">{label}</dt>
            <dd className="mt-1 break-words text-xl font-extrabold text-white sm:text-2xl">{naira(value)}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-sm leading-6 text-slate-400">
        {analysis.count} transactions from {dayName(analysis.from)} to {dayName(analysis.to)}.
        {confidence && ` ${confidence.reason}`}
      </p>
    </section>
  );
};

export const ForecastPanel = ({ forecast }) => (
  <Panel title="Next month estimate" description="Weighted towards your latest months. An estimate, not a promise.">
    <p className="mt-4 text-sm font-medium text-slate-500">Expected spending</p>
    <p className="break-words text-3xl font-extrabold tracking-tight text-slate-950">{naira(forecast.expense)}</p>
    <p className="mt-1 text-sm text-slate-600">Likely between {naira(forecast.low)} and {naira(forecast.high)}.</p>
    <dl className="mt-4 divide-y divide-slate-100 text-sm">
      {[["Expected income", forecast.income], ["Expected left over", forecast.surplus], ["Of spending, regular payments", forecast.committed]].map(([label, value]) => (
        <div key={label} className="flex flex-wrap justify-between gap-x-4 py-2.5">
          <dt className="text-slate-600">{label}</dt>
          <dd className="font-bold tabular-nums text-slate-950">{naira(value)}</dd>
        </div>
      ))}
    </dl>
  </Panel>
);

export const CategoryPanel = ({ categories }) => (
  <Panel title="Where money goes" description="Average spending in a month, and what to expect next.">
    {categories.length === 0 ? (
      <p className="mt-4 text-sm text-slate-500">No spending in this period.</p>
    ) : (
      <ul className="mt-4 space-y-4">
        {categories.map(({ category, monthly, next, share, change }) => (
          <li key={category}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <p className="text-sm font-bold text-slate-950">{category} <span className="font-medium text-slate-500">{share}%</span></p>
              <p className="text-sm font-bold tabular-nums text-slate-950">{naira(monthly)}</p>
            </div>
            <div className="mt-1.5 h-2 rounded-full bg-slate-100" aria-hidden="true">
              <div className="h-2 rounded-full bg-blue-600" style={{ width: `${Math.max(share, 2)}%` }} />
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Next month about {naira(next)}.{change !== null && ` ${describeChange(change)}.`}
            </p>
          </li>
        ))}
      </ul>
    )}
  </Panel>
);

export const RecurringPanel = ({ recurring }) => (
  <Panel title="Regular payments" description="Similar amounts that come back about once a month.">
    {recurring.length === 0 ? (
      <p className="mt-4 text-sm leading-6 text-slate-500">None found yet. At least two months of history are needed.</p>
    ) : (
      <ul className="mt-2 divide-y divide-slate-100">
        {recurring.map((item) => {
          const incoming = item.type === "income";
          const Icon = incoming ? ArrowDownLeft : ArrowUpRight;
          return (
            <li key={`${item.type}-${item.title}`} className="flex items-start gap-3 py-3">
              <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${incoming ? "text-blue-600" : "text-orange-600"}`} aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="break-words text-sm font-bold text-slate-950">{item.title}</p>
                <p className="text-xs text-slate-500">{incoming ? "Money in" : "Money out"} · {item.category} · around day {item.day}</p>
              </div>
              <p className="text-sm font-bold tabular-nums text-slate-950">{naira(item.amount)}</p>
            </li>
          );
        })}
      </ul>
    )}
  </Panel>
);
