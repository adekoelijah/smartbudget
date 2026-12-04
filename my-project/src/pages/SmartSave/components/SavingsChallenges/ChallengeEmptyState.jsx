import { Trophy } from "lucide-react";

import { BUTTON } from "../../../../components/ui/buttonStyles";

const ChallengeEmptyState = ({ hasChallenges, onCreate, onShowAll }) => (
  <section className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-blue-600">
      <Trophy className="h-7 w-7" aria-hidden="true" />
    </div>
    <h2 className="mt-5 text-xl font-bold text-slate-950">
      {hasChallenges ? "Nothing in this view" : "Start your first challenge"}
    </h2>
    <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
      {hasChallenges
        ? "None of your challenges have this status."
        : "Pick a target and a deadline, and see how much to put aside each week to get there."}
    </p>
    <button type="button" onClick={hasChallenges ? onShowAll : onCreate} className={`${BUTTON.primary} mt-6`}>
      {hasChallenges ? "Show all challenges" : "New challenge"}
    </button>
  </section>
);

export default ChallengeEmptyState;
