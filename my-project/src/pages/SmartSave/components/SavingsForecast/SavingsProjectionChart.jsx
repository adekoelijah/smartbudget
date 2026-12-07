import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { formatSavingsCurrency } from "../../../../utils/smartSave/savingsFormatters";

// Blue and orange, checked for colour-blind separation; the dash backs up the hue.
const SERIES = [
  { key: "pace", label: "At your amount", color: "#2a78d6", dash: undefined },
  { key: "needed", label: "Needed to finish on time", color: "#eb6834", dash: "6 4" },
];

const compact = (value) => new Intl.NumberFormat("en-NG", { notation: "compact", maximumFractionDigits: 1 }).format(value);

const Key = ({ color, dash }) => (
  <svg width="20" height="8" aria-hidden="true" className="shrink-0">
    <line x1="0" y1="4" x2="20" y2="4" stroke={color} strokeWidth="2" strokeDasharray={dash} />
  </svg>
);

const Hover = ({ active, payload, money }) => {
  if (!active || !payload?.length) return null;

  const point = payload[0].payload;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs shadow-lg">
      <p className="font-bold text-slate-900">{point.label}</p>
      {SERIES.filter(({ key }) => point[key] !== null).map(({ key, label, color, dash }) => (
        <p key={key} className="mt-1 flex items-center gap-2 text-slate-600">
          <Key color={color} dash={dash} />
          {label}: <span className="font-semibold text-slate-900">{money(point[key])}</span>
        </p>
      ))}
    </div>
  );
};

const SavingsProjectionChart = ({ points, target, currency }) => {
  const money = (value) => formatSavingsCurrency(value, currency);
  // The chart marks the last deposit before the target date.
  const targetLabel = points.find((point) => point.isTarget && point.count > 0)?.label;
  const series = SERIES.filter(({ key }) => points.some((point) => point[key] !== null));

  return (
    <figure className="min-w-0">
      <figcaption className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
        {series.map(({ key, label, color, dash }) => (
          <span key={key} className="flex items-center gap-2">
            <Key color={color} dash={dash} />
            {label}
          </span>
        ))}
        <span className="flex items-center gap-2">
          <Key color="#64748b" dash="2 3" />
          Target
        </span>
      </figcaption>

      <div className="mt-3 h-64 sm:h-72" role="img" aria-label="Projected savings balance over time. The table below lists the values.">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={points} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="#e2e8f0" />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748b" }} tickLine={false} minTickGap={24} />
            <YAxis
              width={48}
              tick={{ fontSize: 11, fill: "#64748b" }}
              tickFormatter={compact}
              tickLine={false}
              axisLine={false}
              domain={[0, (max) => Math.max(max, target) * 1.08]}
            />
            <Tooltip content={<Hover money={money} />} />
            <ReferenceLine y={target} stroke="#64748b" strokeDasharray="2 3" />
            {targetLabel && (
              <ReferenceLine x={targetLabel} stroke="#64748b" strokeDasharray="2 3" label={{ value: "Target date", position: "insideTopLeft", fontSize: 11, fill: "#475569" }} />
            )}
            {series.map(({ key, color, dash }) => (
              <Line
                key={key}
                dataKey={key}
                stroke={color}
                strokeWidth={2}
                strokeDasharray={dash}
                dot={false}
                activeDot={{ r: 4 }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>

      <details className="mt-3 text-sm">
        <summary className="cursor-pointer font-semibold text-slate-700">Show as a table</summary>
        <div className="mt-2 max-h-64 overflow-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-slate-50 text-slate-500">
              <tr>
                <th scope="col" className="px-3 py-2">Month</th>
                {series.map(({ key, label }) => (
                  <th key={key} scope="col" className="px-3 py-2 text-right">{label}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums text-slate-700">
              {points.map((point) => (
                <tr key={point.count}>
                  <th scope="row" className="px-3 py-2 font-medium">{point.label}</th>
                  {series.map(({ key }) => (
                    <td key={key} className="px-3 py-2 text-right">{money(point[key])}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
};

export default SavingsProjectionChart;
