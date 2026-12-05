import { PERIODS } from "../reportView";

const CONTROL =
  "mt-1 h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 focus-visible:outline-2 focus-visible:outline-blue-600";

const PeriodBar = ({ filters, error, description, onChange }) => (
  <section aria-label="Report period" className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
    <div role="group" aria-label="Period" className="flex flex-wrap gap-2">
      {PERIODS.map((period) => (
        <button
          key={period.value}
          type="button"
          aria-pressed={filters.period === period.value}
          onClick={() => onChange("period", period.value)}
          className={`min-h-10 rounded-full px-4 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${filters.period === period.value ? "bg-slate-950 text-white" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"}`}
        >
          {period.label}
        </button>
      ))}
    </div>
    {filters.period === "custom" && (
      <div className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] gap-3">
        {[["from", "From"], ["to", "To"]].map(([key, label]) => (
          <label key={key} className="block min-w-0 text-xs font-semibold text-slate-600">
            {label}
            <input type="date" value={filters[key]} aria-invalid={Boolean(error)} onChange={(event) => onChange(key, event.target.value)} className={CONTROL} />
          </label>
        ))}
      </div>
    )}
    {error ? (
      <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>
    ) : (
      <p className="mt-3 text-sm text-slate-500">{description}</p>
    )}
  </section>
);

export default PeriodBar;
