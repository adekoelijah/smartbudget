// `today` marks how far through the month we are, as a percentage.
const BudgetBar = ({ label, percent, today, tone, track = "bg-slate-100", marker = "bg-slate-950" }) => {
  const width = Math.min(Math.max(percent, 0), 100);

  return (
    <div className="relative py-1">
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(width)}
        className={`h-2.5 overflow-hidden rounded-full ${track}`}
      >
        <div className={`h-full rounded-full ${tone}`} style={{ width: `${width}%` }} />
      </div>
      <span className={`absolute inset-y-0 w-0.5 -translate-x-1/2 rounded ${marker}`} style={{ left: `${today}%` }} aria-hidden="true" />
    </div>
  );
};

export default BudgetBar;
