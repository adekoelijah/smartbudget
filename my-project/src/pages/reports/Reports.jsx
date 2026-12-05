import { ArrowRight, BarChart3, Download, FileText, RefreshCw, WifiOff } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { BUTTON } from "../../components/ui/buttonStyles";
import { SectionError } from "../../components/ui/Panel";
import useDashboard from "../../hooks/useDashboard";
import { toCsv } from "../../utils/csv";
import { localDateString } from "../../utils/dates";
import { downloadCsv } from "../../utils/download";
import { naira } from "../../utils/naira";
import { budgetOverview } from "../budgets/budgetView";
import BudgetStatus from "../dashboard/components/BudgetStatus";
import CashFlow from "../dashboard/components/CashFlow";
import Highlights from "../dashboard/components/Highlights";
import { csvRows, highlights, normalizeTransactions } from "../dashboard/dashboardView";
import { rangeError } from "../transactions/transactionsView";
import CategoryReport from "./components/CategoryReport";
import LargestExpenses from "./components/LargestExpenses";
import PeriodBar from "./components/PeriodBar";
import ReportSummary from "./components/ReportSummary";
import { downloadReport } from "./reportPdf";
import { buildReport, describePeriod, readFilters } from "./reportView";

const SPLIT = "grid grid-cols-[repeat(auto-fit,minmax(min(100%,24rem),1fr))] gap-6";

const Loading = () => (
  <div role="status" className="mt-6 animate-pulse space-y-6">
    <span className="sr-only">Loading your report</span>
    <div aria-hidden="true" className="h-32 rounded-3xl bg-slate-200" />
    <div aria-hidden="true" className="h-64 rounded-3xl bg-slate-200" />
    <div aria-hidden="true" className="h-80 rounded-3xl bg-slate-200" />
  </div>
);

const Notice = ({ title, text, children }) => (
  <section className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-blue-600">
      <BarChart3 className="h-7 w-7" aria-hidden="true" />
    </div>
    <h2 className="mt-5 text-xl font-bold text-slate-950">{title}</h2>
    <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">{text}</p>
    <div className="mt-6">{children}</div>
  </section>
);

// Opens the transactions behind a category figure, for the same dates.
const transactionsLink = (type, name, range) => {
  const search = new URLSearchParams({ type, category: name.toLowerCase() });
  if (range.from) {
    search.set("period", "custom");
    if (range.from !== "0000-01-01") search.set("from", range.from);
    if (range.to !== "9999-12-31") search.set("to", range.to);
  }
  return `/app/transactions?${search}`;
};

const Reports = () => {
  const { online, transactions, budgets, loading, reload } = useDashboard();
  // The period lives in the address bar, so a report can be reloaded or bookmarked.
  const [params, setParams] = useSearchParams();
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");

  const filters = readFilters(params);
  const error = rangeError(filters);
  const today = localDateString();
  const description = describePeriod(filters, today);

  const change = (key, value) =>
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (!value || value === "this-month") next.delete(key);
        else next.set(key, value);
        return next;
      },
      { replace: true }
    );

  const all = useMemo(() => transactions.data && normalizeTransactions(transactions.data.items), [transactions.data]);
  const report = all && !error ? buildReport(all, filters, today) : null;
  const ready = Boolean(report && report.list.length > 0);

  const filename = (extension) => `smartbudget-report-${filters.period}-${today}.${extension}`;
  const exportCsv = () => downloadCsv(filename("csv"), toCsv(csvRows(report.list)));
  const exportPdf = async () => {
    setExporting(true);
    setExportError("");
    try {
      // Budgets are monthly, so they belong only in the current month's report.
      const overview = filters.period === "this-month" && budgets.data ? budgetOverview(budgets.data.items) : null;
      await downloadReport(filename("pdf"), report, description, overview);
    } catch (failure) {
      console.error("PDF export failed:", failure);
      setExportError("The PDF could not be created. Please try again, or download the CSV.");
    } finally {
      setExporting(false);
    }
  };

  const renderReport = () => {
    if (error) return null;
    if (!ready) {
      return (
        <Notice title="Nothing recorded in this period" text="Choose another period to see a report.">
          <button type="button" onClick={() => change("period", "all")} className={BUTTON.secondary}>Show all time</button>
        </Notice>
      );
    }

    const link = (type) => (category) => (
      <Link
        to={transactionsLink(type, category.name, report.range)}
        className="inline-flex min-h-10 items-center gap-1 rounded-lg text-xs font-bold text-blue-700 hover:text-blue-800 focus-visible:outline-2 focus-visible:outline-blue-600"
      >
        {category.count} {category.count === 1 ? "record" : "records"}
        <span className="sr-only"> in {category.name}</span>
        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
      </Link>
    );

    return (
      <>
        <ReportSummary summary={report.summary} previous={report.previous} range={report.range} />
        <CashFlow key={`${filters.period}-${filters.from}-${filters.to}`} {...report.chart} />
        <div className={SPLIT}>
          <CategoryReport title="Where money went" categories={report.expenses} empty="No expenses recorded in this period." bar="bg-orange-600" linkFor={link("expense")} />
          <CategoryReport title="Where money came from" categories={report.income} empty="No income recorded in this period." bar="bg-blue-600" linkFor={link("income")} />
          <LargestExpenses items={report.largest} />
          <Highlights items={highlights(report.list, naira)} />
        </div>
      </>
    );
  };

  return (
    <div className="min-h-full bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">Reports</h1>
            <p className="mt-1 text-sm text-slate-500">
              Income, spending and categories for a period you choose.
              {transactions.data && ` Updated ${transactions.data.loadedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}.`}
            </p>
          </div>
          <div className="flex w-full flex-wrap gap-2 *:flex-auto sm:w-auto">
            <button type="button" onClick={reload} disabled={loading} className={BUTTON.secondary}>
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
              Refresh
            </button>
            <button type="button" onClick={exportCsv} disabled={!ready} className={BUTTON.secondary}>
              <Download className="h-4 w-4" aria-hidden="true" />
              CSV<span className="sr-only"> of this period&apos;s transactions</span>
            </button>
            <button type="button" onClick={exportPdf} disabled={!ready || exporting} className={BUTTON.primary}>
              <FileText className="h-4 w-4" aria-hidden="true" />
              {exporting ? "Preparing…" : "Download PDF"}
            </button>
          </div>
        </header>

        {!online && (
          <p role="status" className="mt-4 flex items-center gap-2 rounded-2xl bg-amber-50 p-3.5 text-sm text-amber-900">
            <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
            You are offline. Figures may be out of date.
          </p>
        )}
        {exportError && <p role="alert" className="mt-4 rounded-2xl bg-red-50 p-3.5 text-sm text-red-800">{exportError}</p>}
        <SectionError section={transactions} onRetry={reload} />

        {!all ? (
          !transactions.error && <Loading />
        ) : all.length === 0 ? (
          <div className="mt-6">
            <Notice title="No records to report on yet" text="Reports are worked out from the income and expenses you record.">
              <Link to="/app/transactions?add=expense" className={BUTTON.primary}>Add a transaction</Link>
            </Notice>
          </div>
        ) : (
          <div className="mt-6 space-y-6">
            <PeriodBar filters={filters} error={error} description={description} onChange={change} />
            {renderReport()}
            <BudgetStatus section={budgets} onRetry={reload} />
          </div>
        )}
      </div>
    </div>
  );
};

export default Reports;
