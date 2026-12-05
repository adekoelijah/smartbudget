import { ArrowLeftRight, ChevronLeft, ChevronRight, Download, FileText, Plus, RefreshCw } from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";

import { BUTTON } from "../../components/ui/buttonStyles";
import { SectionError } from "../../components/ui/Panel";
import useTransactionLedger from "../../hooks/useTransactionLedger";
import { toCsv } from "../../utils/csv";
import { localDateString } from "../../utils/dates";
import { downloadCsv } from "../../utils/download";
import { csvRows, summarize } from "../dashboard/dashboardView";
import DeleteTransactionDialog from "./components/DeleteTransactionDialog";
import FilterBar from "./components/FilterBar";
import LedgerSummary from "./components/LedgerSummary";
import TransactionDialog from "./components/TransactionDialog";
import TransactionList from "./components/TransactionList";
import { downloadPdf } from "./transactionsPdf";
import { applyFilters, categoryOptions, describeFilters, isFiltered, paginate, rangeError, readFilters } from "./transactionsView";

const DEFAULTS = { type: "all", period: "all", sort: "newest", page: "1" };

const Loading = () => (
  <div role="status" className="mt-6 animate-pulse space-y-6">
    <span className="sr-only">Loading your transactions</span>
    <div aria-hidden="true" className="h-56 rounded-3xl bg-slate-200" />
    <div aria-hidden="true" className="h-36 rounded-3xl bg-slate-200" />
    <div aria-hidden="true" className="h-96 rounded-3xl bg-slate-200" />
  </div>
);

const Empty = ({ onAdd }) => (
  <section className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-blue-600">
      <ArrowLeftRight className="h-7 w-7" aria-hidden="true" />
    </div>
    <h2 className="mt-5 text-xl font-bold text-slate-950">Record your first transaction</h2>
    <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
      Add what you earn and spend. Totals, budgets and reports are worked out from these records.
    </p>
    <button type="button" onClick={onAdd} className={`${BUTTON.primary} mt-6`}>
      <Plus className="h-4 w-4" aria-hidden="true" />
      Add a transaction
    </button>
  </section>
);

const Pager = ({ page, onPage }) => (
  <nav aria-label="Pages" className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 p-4 sm:px-5">
    <p role="status" className="text-sm text-slate-500">
      {page.first}–{page.last} of {page.total}
    </p>
    {page.pages > 1 && (
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => onPage(page.page - 1)} disabled={page.page === 1} className={BUTTON.secondary}>
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Previous
        </button>
        <span className="text-sm font-semibold tabular-nums text-slate-700">
          <span className="sr-only">Page </span>
          {page.page} / {page.pages}
        </span>
        <button type="button" onClick={() => onPage(page.page + 1)} disabled={page.page === page.pages} className={BUTTON.secondary}>
          Next
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    )}
  </nav>
);

const Transactions = () => {
  const { section, reload, save, remove } = useTransactionLedger();
  // Filters, page and the add dialog live in the address bar, so reload and Back keep them.
  const [params, setParams] = useSearchParams();
  // At most one of these dialogs is open: { type: "edit" | "delete", item }
  const [dialog, setDialog] = useState(null);
  const [notice, setNotice] = useState("");
  const [exportError, setExportError] = useState("");

  const filters = readFilters(params);
  const adding = ["expense", "income"].includes(params.get("add")) ? params.get("add") : "";
  const today = localDateString();

  const update = (changes) =>
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        for (const [key, value] of Object.entries(changes)) {
          if (!value || DEFAULTS[key] === value) next.delete(key);
          else next.set(key, value);
        }
        return next;
      },
      { replace: true }
    );
  // A new filter starts again from the first page.
  const change = (key, value) => update({ [key]: value, page: "" });
  const clearFilters = () => setParams({}, { replace: true });
  const openAdd = () => {
    setNotice("");
    update({ add: "expense" });
  };
  const closeAdd = () => update({ add: "" });
  const close = () => setDialog(null);

  const records = section.data?.items;
  const matching = records && applyFilters(records, filters, today);
  const filtered = isFiltered(filters);
  const scope = describeFilters(filters, today);

  const create = async (payload) => {
    await save(null, payload);
    setNotice(`${payload.type === "income" ? "Income" : "Expense"} saved.${filtered ? " Your filters may hide it." : ""}`);
  };
  const edit = async (payload) => {
    await save(dialog.item.id, payload);
    setNotice("Changes saved.");
  };
  const destroy = async (id) => {
    await remove(id);
    setNotice("Transaction deleted.");
  };

  const filename = (extension) => `smartbudget-transactions-${today}.${extension}`;
  const exportCsv = () => downloadCsv(filename("csv"), toCsv(csvRows(matching)));
  const exportPdf = async () => {
    setExportError("");
    try {
      await downloadPdf(filename("pdf"), matching, scope);
    } catch (error) {
      console.error("PDF export failed:", error);
      setExportError("The PDF could not be created. Please try again, or download the CSV.");
    }
  };

  const renderContent = () => {
    if (!records) return section.error ? null : <Loading />;
    if (records.length === 0) return <div className="mt-6"><Empty onAdd={openAdd} /></div>;

    const page = paginate(matching, filters.page);

    return (
      <div className="mt-6 space-y-6">
        {!rangeError(filters) && <LedgerSummary summary={summarize(matching)} scope={scope} />}
        <FilterBar filters={filters} categories={categoryOptions(records)} onChange={change} />

        <section aria-labelledby="ledger-title" className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:px-5">
            <h2 id="ledger-title" className="text-lg font-bold text-slate-950">
              {filtered ? "Matching transactions" : "All transactions"}
            </h2>
            <div className="flex flex-wrap gap-2">
              {filtered && <button type="button" onClick={clearFilters} className={BUTTON.secondary}>Clear filters</button>}
              <button type="button" onClick={exportCsv} disabled={matching.length === 0} className={BUTTON.secondary}>
                <Download className="h-4 w-4" aria-hidden="true" />
                CSV
                <span className="sr-only"> of the transactions shown</span>
              </button>
              <button type="button" onClick={exportPdf} disabled={matching.length === 0} className={BUTTON.secondary}>
                <FileText className="h-4 w-4" aria-hidden="true" />
                PDF
                <span className="sr-only"> of the transactions shown</span>
              </button>
            </div>
          </div>
          {exportError && <p role="alert" className="mx-4 mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-800 sm:mx-5">{exportError}</p>}

          {matching.length === 0 ? (
            <div className="border-t border-slate-100 px-6 py-12 text-center">
              <p className="text-sm text-slate-600">{rangeError(filters) || "No transactions match these filters."}</p>
              <button type="button" onClick={clearFilters} className={`${BUTTON.secondary} mt-4`}>Show everything</button>
            </div>
          ) : (
            <>
              <TransactionList
                items={page.items}
                all={matching}
                grouped={filters.sort === "newest" || filters.sort === "oldest"}
                today={today}
                onEdit={(item) => setDialog({ type: "edit", item })}
                onDelete={(item) => setDialog({ type: "delete", item })}
              />
              <Pager page={page} onPage={(number) => update({ page: String(number) })} />
            </>
          )}
        </section>
      </div>
    );
  };

  return (
    <div className="min-h-full bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">Transactions</h1>
            <p className="mt-1 text-sm text-slate-500">Every income and expense you have recorded.</p>
          </div>
          <div className="flex w-full flex-wrap gap-2 *:flex-auto sm:w-auto">
            <button type="button" onClick={reload} disabled={section.loading} className={BUTTON.secondary}>
              <RefreshCw className={`h-4 w-4 ${section.loading ? "animate-spin" : ""}`} aria-hidden="true" />
              Refresh
            </button>
            <button type="button" onClick={openAdd} className={BUTTON.primary}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add transaction
            </button>
          </div>
        </header>

        <p role="status" className={notice ? "mt-4 rounded-2xl bg-emerald-50 p-3.5 text-sm font-semibold text-emerald-900" : "sr-only"}>
          {notice}
        </p>
        <SectionError section={section} onRetry={reload} />
        {renderContent()}

        {adding && <TransactionDialog type={adding} onSave={create} onClose={closeAdd} />}
        {dialog?.type === "edit" && <TransactionDialog transaction={dialog.item} onSave={edit} onClose={close} />}
        {dialog?.type === "delete" && <DeleteTransactionDialog transaction={dialog.item} onDelete={destroy} onClose={close} />}
      </div>
    </div>
  );
};

export default Transactions;
