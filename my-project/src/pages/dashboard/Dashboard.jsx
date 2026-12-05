import { Download, Minus, Plus, ReceiptText, RefreshCw, WifiOff } from "lucide-react";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";

import { BUTTON } from "../../components/ui/buttonStyles";
import { SectionError } from "../../components/ui/Panel";
import useDashboard from "../../hooks/useDashboard";
import { createTransaction } from "../../services/transactionService";
import { toCsv } from "../../utils/csv";
import { localDateString } from "../../utils/dates";
import { downloadCsv } from "../../utils/download";
import BudgetStatus from "./components/BudgetStatus";
import CashFlow from "./components/CashFlow";
import Highlights from "./components/Highlights";
import RecentTransactions from "./components/RecentTransactions";
import Spending from "./components/Spending";
import SummaryBand from "./components/SummaryBand";
import TransactionDialog from "../transactions/components/TransactionDialog";
import {
  PERIODS,
  cashFlowBuckets,
  categoryBreakdown,
  csvRows,
  describeRange,
  expertMessage,
  highlights,
  inRange,
  normalizeTransactions,
  periodRange,
  readPeriod,
  recentTransactions,
  summarize,
} from "./dashboardView";
import { naira } from "../../utils/naira";

const SPLIT = "grid grid-cols-[repeat(auto-fit,minmax(min(100%,24rem),1fr))] gap-6";

const Loading = () => (
  <div role="status" className="mt-6 animate-pulse space-y-6">
    <span className="sr-only">Loading your dashboard</span>
    <div aria-hidden="true" className="h-72 rounded-3xl bg-slate-200" />
    <div aria-hidden="true" className="h-80 rounded-3xl bg-slate-200" />
  </div>
);

const GetStarted = ({ onAdd }) => (
  <section className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-blue-600">
      <ReceiptText className="h-7 w-7" aria-hidden="true" />
    </div>
    <h2 className="mt-5 text-xl font-bold text-slate-950">Record your first transaction</h2>
    <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
      Your balance, cash flow and spending breakdown are worked out from what you record here.
    </p>
    <div className="mt-6 flex flex-wrap justify-center gap-2">
      <button type="button" onClick={() => onAdd("income")} className={BUTTON.primary}>Record income</button>
      <button type="button" onClick={() => onAdd("expense")} className={BUTTON.secondary}>Record an expense</button>
    </div>
  </section>
);

const PeriodPicker = ({ value, onChange }) => (
  <div role="group" aria-label="Period" className="grid w-full grid-cols-[repeat(auto-fit,minmax(6.5rem,1fr))] gap-1 rounded-2xl border border-slate-200 bg-white p-1 sm:flex sm:w-auto">
    {PERIODS.map((period) => (
      <button
        key={period.value}
        type="button"
        aria-pressed={value === period.value}
        onClick={() => onChange(period.value)}
        className={`min-h-10 rounded-xl px-3.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${value === period.value ? "bg-slate-950 text-white" : "text-slate-600 hover:bg-slate-100"}`}
      >
        {period.label}
      </button>
    ))}
  </div>
);

const Content = ({ section, budgets, period, today, onPeriod, onAdd, onRetry }) => {
  const all = useMemo(() => normalizeTransactions(section.data.items), [section.data]);

  if (all.length === 0) {
    return (
      <>
        <GetStarted onAdd={onAdd} />
        <BudgetStatus section={budgets} onRetry={onRetry} />
      </>
    );
  }

  const range = periodRange(period, today);
  const list = inRange(all, range);
  const current = summarize(list);
  const overall = summarize(all);
  const periodLabel = PERIODS.find((item) => item.value === period).label;

  const exportList = () => downloadCsv(`smartbudget-${period}-${today}.csv`, toCsv(csvRows(list)));

  return (
    <>
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <PeriodPicker value={period} onChange={onPeriod} />
          <button type="button" onClick={exportList} disabled={list.length === 0} className={BUTTON.secondary}>
            <Download className="h-4 w-4" aria-hidden="true" />
            Export CSV
          </button>
        </div>
        <p className="text-sm text-slate-500">{describeRange(range)}</p>
      </div>

      <SummaryBand
        balance={overall.net}
        count={overall.count}
        current={current}
        previous={range.previous && summarize(inRange(all, range.previous))}
        range={range}
      />

      <div className={SPLIT}>
        <CashFlow key={period} {...cashFlowBuckets(all, period, today)} />
        <Spending categories={categoryBreakdown(list)} />
        <BudgetStatus section={budgets} onRetry={onRetry} />
        <Highlights items={highlights(list, naira)} message={expertMessage(current, periodLabel, naira)} />
      </div>

      <RecentTransactions items={recentTransactions(list)} />
    </>
  );
};

const Dashboard = () => {
  const { user, online, transactions, budgets, loading, reload } = useDashboard();
  const [params, setParams] = useSearchParams();
  const period = readPeriod(params.get("period"));
  const [adding, setAdding] = useState(null);
  const today = localDateString();

  const setPeriod = (value) =>
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (value === "this-month") next.delete("period");
        else next.set("period", value);
        return next;
      },
      { replace: true }
    );

  const updatedAt = transactions.data?.loadedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  return (
    <div className="min-h-full bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">Dashboard</h1>
            <p className="mt-1 break-words text-sm text-slate-500">
              {user?.firstName ? `Welcome, ${user.firstName}. ` : ""}Your income, spending and budgets.
              {updatedAt && ` Updated ${updatedAt}.`}
            </p>
          </div>
          <div className="flex w-full flex-wrap gap-2 *:flex-auto sm:w-auto">
            <button type="button" onClick={reload} disabled={loading} className={BUTTON.secondary}>
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
              Refresh
            </button>
            <button type="button" onClick={() => setAdding("income")} className={BUTTON.secondary}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add income
            </button>
            <button type="button" onClick={() => setAdding("expense")} className={BUTTON.primary}>
              <Minus className="h-4 w-4" aria-hidden="true" />
              Add expense
            </button>
          </div>
        </header>

        {!online && (
          <p role="status" className="mt-4 flex items-center gap-2 rounded-2xl bg-amber-50 p-3.5 text-sm text-amber-900">
            <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
            You are offline. Figures may be out of date.
          </p>
        )}

        <SectionError section={transactions} onRetry={reload} />

        {transactions.data ? (
          <div className="mt-6 space-y-6">
            <Content
              section={transactions}
              budgets={budgets}
              period={period}
              today={today}
              onPeriod={setPeriod}
              onAdd={setAdding}
              onRetry={reload}
            />
          </div>
        ) : (
          !transactions.error && <Loading />
        )}

        {adding && (
          <TransactionDialog
            type={adding}
            onSave={async (payload) => {
              await createTransaction(payload);
              reload();
            }}
            onClose={() => setAdding(null)}
          />
        )}
      </div>
    </div>
  );
};

export default Dashboard;
