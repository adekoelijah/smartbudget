import { AlertTriangle, PieChart, Plus, RefreshCw, Search } from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";

import { BUTTON } from "../../components/ui/buttonStyles";
import { SectionError } from "../../components/ui/Panel";
import useBudgetBoard from "../../hooks/useBudgetBoard";
import { localDateString } from "../../utils/dates";
import { withParam } from "../../utils/searchParams";
import { CATEGORIES } from "../transactions/transactionForm";
import {
  SHOWS,
  SORTS,
  budgetOverview,
  categorySuggestions,
  expensesFor,
  expensesInMonth,
  filterBudgets,
  monthPace,
  needsAttention,
  readShow,
  readSort,
  unbudgeted,
} from "./budgetView";
import BudgetCard from "./components/BudgetCard";
import BudgetFormDialog from "./components/BudgetFormDialog";
import BudgetSummary from "./components/BudgetSummary";
import DeleteBudgetDialog from "./components/DeleteBudgetDialog";
import Unbudgeted from "./components/Unbudgeted";

const GRID = "grid grid-cols-[repeat(auto-fill,minmax(min(100%,20rem),1fr))] gap-4";

const DEFAULTS = { show: "all", sort: "usage" };

const Loading = () => (
  <div role="status" className="mt-6 animate-pulse space-y-6">
    <span className="sr-only">Loading your budgets</span>
    <div aria-hidden="true" className="h-64 rounded-3xl bg-slate-200" />
    <div aria-hidden="true" className={GRID}>
      {[0, 1, 2].map((key) => <div key={key} className="h-72 rounded-3xl bg-slate-200" />)}
    </div>
  </div>
);

const Empty = ({ onCreate }) => (
  <section className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-blue-600">
      <PieChart className="h-7 w-7" aria-hidden="true" />
    </div>
    <h2 className="mt-5 text-xl font-bold text-slate-950">Create your first budget</h2>
    <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
      Choose a category and a monthly limit. Expenses you record in that category are counted against it.
    </p>
    <button type="button" onClick={onCreate} className={`${BUTTON.primary} mt-6`}>
      <Plus className="h-4 w-4" aria-hidden="true" />
      Create a budget
    </button>
  </section>
);

const Toolbar = ({ items, show, sort, query, onChange }) => (
  <div className="flex flex-wrap items-center gap-3">
    <div role="group" aria-label="Filter budgets" className="flex flex-wrap gap-2">
      {SHOWS.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={show === option.value}
          onClick={() => onChange("show", option.value)}
          className={`min-h-10 rounded-full px-4 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${show === option.value ? "bg-slate-950 text-white" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"}`}
        >
          {option.label} ({option.value === "all" ? items.length : items.filter(needsAttention).length})
        </button>
      ))}
    </div>
    <div className="relative min-w-0 flex-1 basis-52">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
      <input
        type="search"
        aria-label="Search budgets"
        placeholder="Search budgets"
        value={query}
        onChange={(event) => onChange("q", event.target.value)}
        className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm focus-visible:outline-2 focus-visible:outline-blue-600"
      />
    </div>
    <select
      aria-label="Sort budgets"
      value={sort}
      onChange={(event) => onChange("sort", event.target.value)}
      className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 focus-visible:outline-2 focus-visible:outline-blue-600"
    >
      {SORTS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select>
  </div>
);

const Budgets = () => {
  const { budgets, transactions, loading, reload, save, remove } = useBudgetBoard();
  // Filters live in the address bar, so reload and Back keep them.
  const [params, setParams] = useSearchParams();
  // At most one dialog is open: { type: "form" | "delete", budget?, category? }
  const [dialog, setDialog] = useState(null);

  const show = readShow(params.get("show"));
  const sort = readSort(params.get("sort"));
  const query = params.get("q") ?? "";
  const today = localDateString();
  const pace = monthPace(today);

  const change = (key, value) => setParams((previous) => withParam(previous, key, value, DEFAULTS), { replace: true });
  const clearFilters = () => setParams({}, { replace: true });
  const create = (category = "") => setDialog({ type: "form", category });
  const close = () => setDialog(null);

  const overview = budgets.data && budgetOverview(budgets.data.items);
  const records = transactions.data?.items;
  const expenses = records && expensesInMonth(records, today.slice(0, 7));
  const uncovered = expenses && overview ? unbudgeted(expenses, overview.items) : [];

  const renderContent = () => {
    if (!overview) return budgets.error ? null : <Loading />;

    const visible = filterBudgets(overview.items, { show, sort, query });

    return (
      <div className="mt-6 space-y-6">
        <SectionError section={transactions} onRetry={reload} />

        {overview.items.length === 0 ? (
          <Empty onCreate={() => create()} />
        ) : (
          <>
            <BudgetSummary overview={overview} pace={pace} />
            {overview.duplicated.length > 0 && (
              <p className="flex gap-2 rounded-2xl bg-amber-50 p-3.5 text-sm leading-6 text-amber-900">
                <AlertTriangle className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
                {overview.duplicated.map((item) => item.name).join(", ")} share a category, so each counts the same expenses. The
                totals count them once. Delete or re-categorise the extra budget.
              </p>
            )}
            <section aria-label="Your budgets" className="space-y-4">
              <Toolbar items={overview.items} show={show} sort={sort} query={query} onChange={change} />
              {visible.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
                  <p className="text-sm text-slate-600">No budgets match these filters.</p>
                  <button type="button" onClick={clearFilters} className={`${BUTTON.secondary} mt-4`}>Clear filters</button>
                </div>
              ) : (
                <div className={GRID}>
                  {visible.map((budget) => (
                    <BudgetCard
                      key={budget._id}
                      budget={budget}
                      expenses={expenses && expensesFor(budget, expenses)}
                      pace={pace}
                      onEdit={(item) => setDialog({ type: "form", budget: item })}
                      onDelete={(item) => setDialog({ type: "delete", budget: item })}
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {uncovered.length > 0 && <Unbudgeted groups={uncovered} onCreate={create} />}
      </div>
    );
  };

  return (
    <div className="min-h-full bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">Budgets</h1>
            <p className="mt-1 text-sm text-slate-500">Monthly limits by category, compared with the expenses you record.</p>
          </div>
          <div className="flex w-full flex-wrap gap-2 *:flex-auto sm:w-auto">
            <button type="button" onClick={reload} disabled={loading} className={BUTTON.secondary}>
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
              Refresh
            </button>
            <button type="button" onClick={() => create()} disabled={!overview} className={BUTTON.primary}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create budget
            </button>
          </div>
        </header>

        <SectionError section={budgets} onRetry={reload} />
        {renderContent()}

        {dialog?.type === "form" && (
          <BudgetFormDialog
            budget={dialog.budget}
            category={dialog.category}
            budgets={overview.items}
            suggestions={categorySuggestions(records ?? [], CATEGORIES.expense)}
            transactions={records}
            today={today}
            onSave={save}
            onClose={close}
          />
        )}
        {dialog?.type === "delete" && <DeleteBudgetDialog budget={dialog.budget} onDelete={remove} onClose={close} />}
      </div>
    </div>
  );
};

export default Budgets;
