import { Trophy } from "lucide-react";
import { Link } from "react-router-dom";

import { BUTTON } from "../../../../components/ui/buttonStyles";

export const NEW_CHALLENGE_PATH = "/app/smart-save/challenges/new";

const ChallengeEmptyState = ({ hasChallenges, onShowAll }) => (
  <section className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-blue-600">
      <Trophy className="h-7 w-7" aria-hidden="true" />
    </div>
    <h2 className="mt-5 text-xl font-bold text-slate-950">{hasChallenges ? "Nothing in this view" : "Start your first challenge"}</h2>
    <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
      {hasChallenges
        ? "None of your challenges are in this view."
        : "A challenge is a short sprint that pushes one of your goals forward. Pick a goal, a target and a deadline, and see exactly what to save each period."}
    </p>
    {hasChallenges ? (
      <button type="button" onClick={onShowAll} className={`${BUTTON.primary} mt-6`}>
        Show all challenges
      </button>
    ) : (
      <Link to={NEW_CHALLENGE_PATH} className={`${BUTTON.primary} mt-6`}>
        New challenge
      </Link>
    )}
  </section>
);

export default ChallengeEmptyState;
