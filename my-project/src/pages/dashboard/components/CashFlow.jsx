import { useState } from "react";

import { Panel } from "../../../components/ui/Panel";
import { compactNaira, naira } from "../../../utils/naira";

const SERIES = [
  { key: "income", label: "Income", colour: "bg-blue-600" },
  { key: "expense", label: "Expenses", colour: "bg-orange-600" },
];

const CashFlow = ({ buckets, unit, truncated }) => {
  const [active, setActive] = useState(null);
  const peak = Math.max(0, ...buckets.flatMap((bucket) => [bucket.income, bucket.expense]));
  const shown = active === null ? null : buckets[active];

  return (
    <Panel title="Cash flow" description={`Income and expenses by ${unit}.${truncated ? " Showing the last 12 months." : ""}`}>
      <ul className="mt-4 flex flex-wrap gap-4" aria-label="Chart key">
        {SERIES.map((series) => (
          <li key={series.key} className="flex items-center gap-2 text-sm font-medium text-slate-600">
            <span className={`h-3 w-3 rounded-sm ${series.colour}`} aria-hidden="true" />
            {series.label}
          </li>
        ))}
      </ul>

      {peak === 0 ? (
        <p className="mt-4 flex h-52 items-center justify-center rounded-2xl border border-dashed border-slate-200 px-4 text-center text-sm text-slate-500">
          Nothing was recorded in this period.
        </p>
      ) : (
        <>
          <p className="mt-3 min-h-10 text-sm text-slate-600" aria-live="polite">
            {shown ? (
              <>
                <strong className="text-slate-950">{shown.name}:</strong> {naira(shown.income)} in, {naira(shown.expense)} out,{" "}
                {naira(shown.net)} net
              </>
            ) : (
              "Select a column to see its figures."
            )}
          </p>

          <div className="mt-2 flex gap-2">
            <div className="flex h-48 flex-col justify-between text-right text-xs tabular-nums text-slate-400" aria-hidden="true">
              <span>{compactNaira(peak)}</span>
              <span>{compactNaira(peak / 2)}</span>
              <span>0</span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="relative h-48">
                <div className="absolute inset-0 flex flex-col justify-between" aria-hidden="true">
                  <span className="border-t border-slate-100" />
                  <span className="border-t border-slate-100" />
                  <span className="border-t border-slate-300" />
                </div>
                <div className="relative flex h-full">
                  {buckets.map((bucket, index) => (
                    <button
                      key={bucket.name}
                      type="button"
                      onClick={() => setActive(index)}
                      onFocus={() => setActive(index)}
                      onMouseEnter={() => setActive(index)}
                      aria-label={`${bucket.name}: income ${naira(bucket.income)}, expenses ${naira(bucket.expense)}`}
                      className={`flex h-full min-w-0 flex-1 items-end justify-center gap-0.5 rounded-t-lg px-0.5 focus-visible:outline-2 focus-visible:outline-blue-600 ${active === index ? "bg-slate-100/70" : ""}`}
                    >
                      {SERIES.map((series) => (
                        <span
                          key={series.key}
                          className={`w-full max-w-5 rounded-t ${series.colour}`}
                          // A recorded amount stays visible however small it is.
                          style={{ height: bucket[series.key] > 0 ? `max(2px, ${(bucket[series.key] / peak) * 100}%)` : 0 }}
                        />
                      ))}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-2 flex" aria-hidden="true">
                {buckets.map((bucket, index) => (
                  // Every other label is dropped on narrow screens once there are too many to fit.
                  <span
                    key={bucket.name}
                    className={`min-w-0 flex-1 whitespace-nowrap text-center text-xs text-slate-500 ${buckets.length > 6 && index % 2 === 0 ? "invisible sm:visible" : ""}`}
                  >
                    {bucket.label}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <details className="mt-3">
            <summary className="min-h-10 cursor-pointer rounded-lg py-2.5 text-sm font-bold text-blue-700 focus-visible:outline-2 focus-visible:outline-blue-600">
              Show figures as a table
            </summary>
            <div className="overflow-x-auto">
              <table className="w-full text-sm tabular-nums">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-xs text-slate-500">
                    <th scope="col" className="py-2 pr-3 font-semibold capitalize">{unit}</th>
                    <th scope="col" className="py-2 pr-3 text-right font-semibold">Income</th>
                    <th scope="col" className="py-2 pr-3 text-right font-semibold">Expenses</th>
                    <th scope="col" className="py-2 text-right font-semibold">Net</th>
                  </tr>
                </thead>
                <tbody>
                  {buckets.map((bucket) => (
                    <tr key={bucket.name} className="border-b border-slate-100 text-slate-700">
                      <th scope="row" className="py-2 pr-3 text-left font-medium">{bucket.name}</th>
                      <td className="py-2 pr-3 text-right">{naira(bucket.income)}</td>
                      <td className="py-2 pr-3 text-right">{naira(bucket.expense)}</td>
                      <td className="py-2 text-right font-semibold">{naira(bucket.net)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </Panel>
  );
};

export default CashFlow;
