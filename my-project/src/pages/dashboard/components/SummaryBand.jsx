import { TrendingDown, TrendingUp } from "lucide-react";

import { formatSpan, percentChange } from "../dashboardView";
import { naira } from "../../../utils/naira";

// Whether a rise is welcome depends on the figure, so the colour does too.
export const Change = ({ current, previous, upIsGood, since }) => {
  const change = percentChange(current, previous);
  if (change === null) return <p className="mt-1 text-xs text-slate-400">Nothing earlier to compare</p>;
  if (change === 0) return <p className="mt-1 text-xs text-slate-400">No change vs {since}</p>;

  const good = change > 0 === upIsGood;
  const Icon = change > 0 ? TrendingUp : TrendingDown;

  return (
    <p className={`mt-1 flex items-start gap-1.5 text-xs font-medium ${good ? "text-emerald-300" : "text-rose-300"}`}>
      <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>
        {change > 0 ? "Up" : "Down"} {Math.abs(change)}% vs {since}
      </span>
    </p>
  );
};

export const Figure = ({ label, value, children }) => (
  <div className="min-w-0 rounded-2xl bg-white/5 p-4 ring-1 ring-inset ring-white/10">
    <dt className="text-xs font-medium text-slate-400">{label}</dt>
    <dd className="mt-1">
      <p className="break-words text-xl font-bold tabular-nums text-white">{value}</p>
      {children}
    </dd>
  </div>
);

const SummaryBand = ({ balance, count, current, previous, range }) => {
  const since = range.previous && formatSpan(range.previous);
  const change = (key, upIsGood) =>
    previous && <Change current={current[key]} previous={previous[key]} upIsGood={upIsGood} since={since} />;

  return (
    <section aria-label="Money summary" className="@container rounded-3xl bg-slate-950 p-6 shadow-lg shadow-slate-950/10 sm:p-8">
      <p className="text-sm font-medium text-slate-400">Recorded balance</p>
      <p className="mt-1 break-words text-4xl font-extrabold tracking-tight tabular-nums text-white sm:text-5xl">{naira(balance)}</p>
      <p className="mt-2 text-sm text-slate-400">
        All income less all expenses across {count} {count === 1 ? "transaction" : "transactions"}. This is not a bank balance.
      </p>

      <dl className="mt-6 grid gap-3 @md:grid-cols-2 @4xl:grid-cols-4">
        <Figure label="Income" value={naira(current.income)}>{change("income", true)}</Figure>
        <Figure label="Expenses" value={naira(current.expense)}>{change("expense", false)}</Figure>
        <Figure label="Net for period" value={naira(current.net)}>
          <p className="mt-1 text-xs text-slate-400">
            {current.net < 0 ? "Spent more than came in" : "Income less expenses"}
          </p>
        </Figure>
        <Figure label="Share of income kept" value={current.savingsRate === null ? "—" : `${Math.floor(current.savingsRate)}%`}>
          <p className="mt-1 text-xs text-slate-400">{current.savingsRate === null ? "No income in this period" : "After expenses"}</p>
        </Figure>
      </dl>
    </section>
  );
};

export default SummaryBand;
