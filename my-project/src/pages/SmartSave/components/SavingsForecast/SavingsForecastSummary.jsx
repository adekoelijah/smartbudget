import { formatSavingsCurrency } from "../../../../utils/smartSave/savingsFormatters";
import { summarize } from "./forecast";

const money = (value) => formatSavingsCurrency(value, "NGN");

const SavingsForecastSummary = ({ goals, today }) => {
  const totals = summarize(goals, today);
  const notes = [
    totals.overdue > 0 && `${totals.overdue} past the target date and left out of the monthly figure.`,
    totals.otherCurrencies > 0 && "Goals in other currencies are not included in these totals.",
  ].filter(Boolean);

  return (
    <>
      <dl className="mt-6 grid gap-3 sm:grid-cols-3">
        {[
          ["Saved across active goals", money(totals.saved), `of ${money(totals.target)}`],
          ["Needed each month", money(totals.required), "to finish every goal on time"],
          ["In your saving plans", money(totals.planned), "each month"],
        ].map(([label, value, detail]) => (
          <div key={label} className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <dt className="text-xs font-medium text-slate-500">{label}</dt>
            <dd className="mt-1 break-words text-xl font-extrabold text-slate-950">{value}</dd>
            <dd className="mt-0.5 break-words text-xs text-slate-500">{detail}</dd>
          </div>
        ))}
      </dl>
      {notes.length > 0 && <p className="mt-2 text-xs text-slate-500">{notes.join(" ")}</p>}
    </>
  );
};

export default SavingsForecastSummary;
