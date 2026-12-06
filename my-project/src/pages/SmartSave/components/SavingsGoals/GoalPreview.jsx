import { formatDay } from "../SavingsForecast/forecast";
import { formatSavingsCurrency } from "../../../../utils/smartSave/savingsFormatters";
import { FEASIBILITY_STYLES } from "./goalEngine";
import { describeSurplusBasis } from "./goalView";

const Figure = ({ label, value }) => (
  <div className="min-w-0">
    <dt className="text-xs text-slate-400">{label}</dt>
    <dd className="mt-0.5 break-words text-base font-bold text-white">{value}</dd>
  </div>
);

const Waiting = ({ children }) => (
  <p role="status" className="rounded-3xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500">
    {children}
  </p>
);

// Affordability needs spending data, which can be loading, failed or missing.
const Affordability = ({ analysis, surplusState, money }) => {
  const { surplus, loading, error, reload } = surplusState;
  const style = FEASIBILITY_STYLES[analysis.status];
  const { alternatives, ratio, free } = analysis;
  const percent = ratio === null ? 100 : Math.min(Math.round(ratio * 100), 100);

  return (
    <section aria-labelledby="afford-title" className="rounded-3xl border border-slate-200 bg-white p-6">
      <div className="flex items-start justify-between gap-3">
        <h2 id="afford-title" className="text-base font-bold text-slate-950">
          Can you afford it?
        </h2>
        {!loading && !error && (
          <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style.className}`}>{style.label}</span>
        )}
      </div>

      {loading && <p className="mt-3 text-sm text-slate-500">Checking your spending…</p>}

      {error && (
        <div role="alert" className="mt-3 text-sm text-red-700">
          {error}{" "}
          <button type="button" onClick={reload} className="font-semibold underline">
            Try again
          </button>
        </div>
      )}

      {!loading && !error && analysis.status === "unknown" && (
        <p className="mt-3 text-sm leading-6 text-slate-600">
          {surplus?.monthsUsed
            ? "This goal's date has passed, so there is no monthly amount to compare."
            : "We cannot tell yet. Import a bank statement so we can see what you usually have left each month."}
        </p>
      )}

      {!loading && !error && analysis.status !== "unknown" && (
        <>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {free > 0 ? (
              <>
                Spare each month after your other goals: <strong className="text-slate-950">{money(free)}</strong>.
              </>
            ) : (
              <>Nothing is spare each month after your other goals.</>
            )}{" "}
            {describeSurplusBasis(surplus)}.
          </p>

          <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
            <div className={`h-full rounded-full ${style.bar}`} style={{ width: `${percent}%` }} />
          </div>
          <div className="mt-2 flex justify-between gap-3 text-xs text-slate-500">
            <span>{ratio === null ? "" : `Uses ${Math.round(ratio * 100)}% of what is spare`}</span>
            <span>Up to 50% comfortable · up to 100% tight</span>
          </div>

          {alternatives && (
            <p className="mt-4 rounded-2xl bg-slate-50 p-3 text-sm leading-6 text-slate-700">
              {analysis.status === "tight" ? "Tight but possible. " : "This is more than you have spare. "}
              Make it comfortable by moving the date out to <strong>{alternatives.extendToMonths} months</strong>
              {alternatives.startWith > 0 && (
                <>
                  , or by already having <strong>{money(alternatives.startWith)}</strong> more saved
                </>
              )}
              {analysis.status === "unrealistic" && (
                <>
                  . The earliest you could finish is <strong>{alternatives.minimumMonths} months</strong>, or lower the target to{" "}
                  <strong>{money(alternatives.reduceTargetTo)}</strong>
                </>
              )}
              .
            </p>
          )}
        </>
      )}
    </section>
  );
};

// The live plan beside the form. `analysis` is null until the amounts are valid.
const GoalPreview = ({ analysis, goal, surplusState, currency = "NGN" }) => {
  const money = (value) => formatSavingsCurrency(value, currency);
  if (!analysis) return <Waiting>Enter a target amount to see what you would need to save.</Waiting>;


  return (
    <div className="space-y-4">
      <section aria-labelledby="need-title" className="rounded-3xl bg-slate-950 p-6 text-white">
        <h2 id="need-title" className="text-sm text-slate-300">
          To reach {money(goal.target)} by {formatDay(analysis.targetDay, { month: "short", year: "numeric" })}, save
        </h2>
        <p className="mt-2 break-words text-3xl font-extrabold tracking-tight sm:text-4xl" aria-live="polite">
          {money(analysis.required)}
          <span className="ml-1 text-base font-medium text-slate-300">a month</span>
        </p>
        <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-white/10 pt-4">
          <Figure label="Each week" value={money(analysis.weekly)} />
          <Figure label="Each day" value={money(analysis.daily)} />
          <Figure label="Days to go" value={analysis.daysLeft} />
        </dl>
      </section>

      <Affordability analysis={analysis} surplusState={surplusState} money={money} />

      <section aria-labelledby="working-title" className="rounded-3xl border border-slate-200 bg-white p-6">
        <h2 id="working-title" className="text-base font-bold text-slate-950">
          How we worked it out
        </h2>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          Target {money(goal.target)} − saved {money(goal.saved)} = <strong className="text-slate-950">{money(analysis.remaining)} left</strong>
          <br />
          {money(analysis.remaining)} ÷ {analysis.deposits} monthly deposits ={" "}
          <strong className="text-slate-950">{money(analysis.required)} a month</strong>, rounded up so you reach the target.
        </p>
        <p className="mt-2 text-xs leading-5 text-slate-500">
          The first deposit is today, then the same day each month. SmartBudget does not move money for you.
        </p>
      </section>
    </div>
  );
};

export default GoalPreview;
