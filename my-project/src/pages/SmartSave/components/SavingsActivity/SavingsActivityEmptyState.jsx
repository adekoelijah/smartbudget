import { History } from "lucide-react";
import { Link } from "react-router-dom";

const BUTTON =
  "mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-slate-950 px-5 text-sm font-bold text-white transition hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950";

const SavingsActivityEmptyState = ({ filtered, onShowAll }) => (
  <section className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-blue-600">
      <History className="h-7 w-7" aria-hidden="true" />
    </div>
    <h2 className="mt-5 text-xl font-bold text-slate-950">
      {filtered ? "Nothing in this view" : "No savings activity yet"}
    </h2>
    <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
      {filtered
        ? "No activity matches this filter."
        : "Money saved towards your goals will be listed here. Adding contributions is not available yet."}
    </p>
    {filtered ? (
      <button type="button" onClick={onShowAll} className={BUTTON}>
        Show all activity
      </button>
    ) : (
      <Link to="/app/smart-save/goals" className={BUTTON}>
        View your goals
      </Link>
    )}
  </section>
);

export default SavingsActivityEmptyState;
