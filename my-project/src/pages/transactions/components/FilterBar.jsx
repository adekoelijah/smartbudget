import { Search } from "lucide-react";

import { PERIODS, SORTS, TYPES, rangeError } from "../transactionsView";

const CONTROL =
  "h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 focus-visible:outline-2 focus-visible:outline-blue-600";
const ROW = "grid grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] gap-3";

const Select = ({ label, value, onChange, children }) => (
  <label className="block min-w-0 text-xs font-semibold text-slate-600">
    {label}
    <select value={value} onChange={(event) => onChange(event.target.value)} className={`${CONTROL} mt-1`}>
      {children}
    </select>
  </label>
);

const options = (list) => list.map((option) => <option key={option.value} value={option.value}>{option.label}</option>);

const FilterBar = ({ filters, categories, onChange }) => {
  const error = rangeError(filters);
  const selected = filters.category.toLowerCase();

  return (
    <section aria-label="Filter transactions" className="space-y-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center gap-3">
        <div role="group" aria-label="Type" className="flex flex-wrap gap-2">
          {TYPES.map((type) => (
            <button
              key={type.value}
              type="button"
              aria-pressed={filters.type === type.value}
              onClick={() => onChange("type", type.value)}
              className={`min-h-10 rounded-full px-4 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${filters.type === type.value ? "bg-slate-950 text-white" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"}`}
            >
              {type.label}
            </button>
          ))}
        </div>
        <div className="relative min-w-0 flex-1 basis-56">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            aria-label="Search title, category or note"
            placeholder="Search title, category or note"
            value={filters.query}
            onChange={(event) => onChange("q", event.target.value)}
            className={`${CONTROL} pl-10`}
          />
        </div>
      </div>

      <div className={ROW}>
        <Select label="Dates" value={filters.period} onChange={(value) => onChange("period", value)}>{options(PERIODS)}</Select>
        <Select label="Category" value={selected} onChange={(value) => onChange("category", value)}>
          <option value="">All categories</option>
          {options(categories)}
          {/* A category from the address bar that no record has. */}
          {selected && !categories.some((category) => category.value === selected) && <option value={selected}>{filters.category}</option>}
        </Select>
        <Select label="Order" value={filters.sort} onChange={(value) => onChange("sort", value)}>{options(SORTS)}</Select>
      </div>

      {filters.period === "custom" && (
        <div className={ROW}>
          {[["from", "From"], ["to", "To"]].map(([key, label]) => (
            <label key={key} className="block min-w-0 text-xs font-semibold text-slate-600">
              {label}
              <input type="date" value={filters[key]} aria-invalid={Boolean(error)} onChange={(event) => onChange(key, event.target.value)} className={`${CONTROL} mt-1`} />
            </label>
          ))}
        </div>
      )}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </section>
  );
};

export default FilterBar;
