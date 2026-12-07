import { toMinor } from "../../../../utils/money";
import { makeMoney } from "../SavingsGoals/goalView";
import { summarize } from "./forecast";
import { statusCounts } from "./forecastDetails";

const money = makeMoney("NGN");

const Tile = ({ label, value, note }) => (
  <div className="min-w-0 rounded-2xl bg-white/5 p-4">
    <dt className="text-xs font-medium text-slate-400">{label}</dt>
    <dd className="mt-1 break-words text-xl font-bold tracking-tight text-white sm:text-2xl">{value}</dd>
    {note && <dd className="mt-1 text-xs leading-5 text-slate-400">{note}</dd>}
  </div>
);

const SavingsForecastSummary = ({ goals, today }) => {
  const totals = summarize(goals, today);
  const counts = statusCounts(goals, today);
  const percent = totals.target > 0 ? Math.floor((toMinor(totals.saved) / toMinor(totals.target)) * 100) : 0;
  const covered = totals.required > 0 ? Math.round((toMinor(totals.planned) / toMinor(totals.required)) * 100) : null;
  const atRisk = (counts.behind ?? 0) + (counts.overdue ?? 0);
  const onTrack = (counts.on_track ?? 0) + (counts.complete ?? 0);
  const notes = [
    totals.overdue > 0 && `${totals.overdue} past the target date and left out of the monthly figure.`,
    totals.otherCurrencies > 0 && "Goals in other currencies are not included in these totals.",
  ].filter(Boolean);

  return (
    <section aria-label="Forecast summary" className="mt-6 rounded-3xl bg-slate-950 p-5 sm:p-6">
      <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Tile label="Saved across active goals" value={money(totals.saved)} note={`of ${money(totals.target)} · ${percent}%`} />
        <Tile label="Needed each month" value={money(totals.required)} note="to finish every goal on time" />
        <Tile
          label="In your saving plans"
          value={money(totals.planned)}
          note={covered === null ? "each month" : `each month · covers ${covered}% of what you need`}
        />
        <Tile
          label="Goals on track"
          value={`${onTrack} of ${goals.length}`}
          note={atRisk > 0 ? `${atRisk} ${atRisk === 1 ? "needs" : "need"} a higher amount or a later date` : "All on time at their starting amount"}
        />
      </dl>
      {notes.length > 0 && <p className="mt-3 text-xs text-slate-400">{notes.join(" ")}</p>}
    </section>
  );
};

export default SavingsForecastSummary;
