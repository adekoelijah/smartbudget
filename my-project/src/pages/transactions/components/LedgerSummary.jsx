import { naira } from "../../../utils/naira";

const LedgerSummary = ({ summary, scope }) => (
  <section aria-label="Totals for the transactions shown" className="@container rounded-3xl bg-slate-950 p-6 shadow-lg shadow-slate-950/10 sm:p-8">
    <p className="text-sm font-medium text-slate-400">Net of money in and out</p>
    <p className="mt-1 break-words text-4xl font-extrabold tracking-tight tabular-nums text-white sm:text-5xl">
      {summary.net < 0 ? "−" : ""}
      {naira(Math.abs(summary.net))}
    </p>
    <p className="mt-2 break-words text-sm text-slate-400">{scope}</p>

    <dl className="mt-6 grid gap-3 @md:grid-cols-3">
      {[
        ["Money in", naira(summary.income), "text-emerald-300"],
        ["Money out", naira(summary.expense), "text-rose-300"],
        ["Transactions", summary.count.toLocaleString("en-NG"), "text-white"],
      ].map(([label, value, tone]) => (
        <div key={label} className="min-w-0 rounded-2xl bg-white/5 p-4 ring-1 ring-inset ring-white/10">
          <dt className="text-xs font-medium text-slate-400">{label}</dt>
          <dd className={`mt-1 break-words text-xl font-bold tabular-nums ${tone}`}>{value}</dd>
        </div>
      ))}
    </dl>
  </section>
);

export default LedgerSummary;
