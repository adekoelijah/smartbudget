import { AlertCircle, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";

import useSavingsActivity from "../../../../hooks/useSavingsActivity";
import { formatSavingsCurrency } from "../../../../utils/smartSave/savingsFormatters";
import SavingsActivityEmptyState from "./SavingsActivityEmptyState";
import SavingsActivityList from "./SavingsActivityList";
import { VIEWS, readFilters } from "./activityView";

const money = (value) => formatSavingsCurrency(value, "NGN");

const SECONDARY_BUTTON =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50";

const Totals = ({ totals }) => (
  <dl className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
    {[
      ["Saved this month", totals ? money(totals.savedThisMonth) : null],
      ["Saved all time", totals ? money(totals.savedAllTime) : null],
      ["In progress", totals ? totals.pendingCount : null],
    ].map(([label, value]) => (
      <div key={label} className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <dt className="text-xs font-medium text-slate-500">{label}</dt>
        <dd className="mt-1 break-words text-xl font-extrabold text-slate-950">{value ?? "—"}</dd>
      </div>
    ))}
  </dl>
);

const Loading = () => (
  <div role="status" className="animate-pulse space-y-3">
    <span className="sr-only">Loading savings activity</span>
    {[0, 1, 2, 3].map((row) => (
      <div key={row} aria-hidden="true" className="h-20 rounded-2xl bg-slate-200" />
    ))}
  </div>
);

const LoadError = ({ message, onRetry }) => (
  <div role="alert" className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
    <AlertCircle className="h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
    <p className="min-w-0 flex-1 text-sm text-red-800">{message}</p>
    <button type="button" onClick={onRetry} className={SECONDARY_BUTTON}>
      Try again
    </button>
  </div>
);

const Pagination = ({ page, totalPages, disabled, onChange }) => (
  <nav aria-label="Activity pages" className="mt-6 flex items-center justify-between gap-3">
    <button type="button" disabled={disabled || page <= 1} onClick={() => onChange(page - 1)} className={SECONDARY_BUTTON}>
      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
      Newer
    </button>
    <p className="text-sm text-slate-500">
      Page {page} of {totalPages}
    </p>
    <button
      type="button"
      disabled={disabled || page >= totalPages}
      onClick={() => onChange(page + 1)}
      className={SECONDARY_BUTTON}
    >
      Older
      <ChevronRight className="h-4 w-4" aria-hidden="true" />
    </button>
  </nav>
);

const SavingsActivityPage = () => {
  // Filters live in the address bar, so reload and Back keep your place.
  const [params, setParams] = useSearchParams();
  const { view, page } = readFilters(params);
  const { data, totals, loading, error, reload } = useSavingsActivity({ view, page });

  const totalPages = data?.pagination.totalPages ?? 0;
  // True for an old link that points past the last page.
  const pastEnd = !loading && totalPages > 0 && page > totalPages;

  const show = (nextView, nextPage = 1, options) =>
    setParams({ view: nextView, page: String(nextPage) }, options);

  useEffect(() => {
    if (pastEnd) setParams({ view, page: String(totalPages) }, { replace: true });
  }, [pastEnd, view, totalPages, setParams]);

  const renderResults = () => {
    if (!data) return loading ? <Loading /> : null;
    if (data.items.length === 0) {
      if (pastEnd) return <Loading />;
      return <SavingsActivityEmptyState filtered={view !== "all"} onShowAll={() => show("all")} />;
    }

    return (
      <div aria-busy={loading} className={loading ? "opacity-60 transition-opacity" : undefined}>
        <SavingsActivityList items={data.items} />
        {totalPages > 1 && (
          <Pagination page={page} totalPages={totalPages} disabled={loading} onChange={(next) => show(view, next)} />
        )}
      </div>
    );
  };

  return (
    <div className="min-h-full bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">Savings activity</h1>
            <p className="mt-1 text-sm text-slate-500">Every save, and every attempt, in one place.</p>
          </div>
          <button type="button" onClick={reload} disabled={loading} className={SECONDARY_BUTTON}>
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
            Refresh
          </button>
        </header>

        <Totals totals={totals} />

        <div role="group" aria-label="Filter activity" className="my-6 flex flex-wrap gap-2">
          {VIEWS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={view === id}
              onClick={() => show(id)}
              className={`min-h-10 rounded-full px-4 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                view === id
                  ? "bg-slate-950 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {error && <LoadError message={error} onRetry={reload} />}
        {renderResults()}
      </div>
    </div>
  );
};

export default SavingsActivityPage;
