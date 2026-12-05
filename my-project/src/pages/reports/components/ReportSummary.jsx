import { naira } from "../../../utils/naira";
import { Change, Figure } from "../../dashboard/components/SummaryBand";
import { formatSpan } from "../../dashboard/dashboardView";

const ReportSummary = ({ summary, previous, range }) => {
  const since = previous && formatSpan(range.previous);
  const change = (key, upIsGood) =>
    previous && <Change current={summary[key]} previous={previous[key]} upIsGood={upIsGood} since={since} />;

  return (
    <section aria-label="Summary of the period" className="@container rounded-3xl bg-slate-950 p-6 shadow-lg shadow-slate-950/10 sm:p-8">
      <p className="text-sm font-medium text-slate-400">Net for the period</p>
      <p className="mt-1 break-words text-4xl font-extrabold tracking-tight tabular-nums text-white sm:text-5xl">
        {summary.net < 0 ? "−" : ""}
        {naira(Math.abs(summary.net))}
      </p>
      <p className="mt-2 text-sm text-slate-400">
        {summary.net < 0 ? "More was spent than came in" : "Income less expenses"}, from {summary.count}{" "}
        {summary.count === 1 ? "transaction" : "transactions"}.
      </p>

      <dl className="mt-6 grid gap-3 @md:grid-cols-3">
        <Figure label="Income" value={naira(summary.income)}>{change("income", true)}</Figure>
        <Figure label="Expenses" value={naira(summary.expense)}>{change("expense", false)}</Figure>
        <Figure label="Share of income kept" value={summary.savingsRate === null ? "—" : `${Math.floor(summary.savingsRate)}%`}>
          <p className="mt-1 text-xs text-slate-400">{summary.savingsRate === null ? "No income in this period" : "After expenses"}</p>
        </Figure>
      </dl>
    </section>
  );
};

export default ReportSummary;
