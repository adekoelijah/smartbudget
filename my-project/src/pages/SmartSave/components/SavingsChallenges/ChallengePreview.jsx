import { CalendarDays } from "lucide-react";

import { makeMoney } from "../SavingsGoals/goalView";
import { FREQUENCY_UNIT, scheduleState } from "./challengeSchedule";
import { formatDay } from "./challengeView";

const dayText = ({ y, m, d }) => formatDay(Date.UTC(y, m, d));
const SHOWN = 4;

// What the challenge will ask, updated as the form changes. `draft` is from draftChallenge.
const ChallengePreview = ({ draft, goal, today }) => {
  const money = makeMoney("NGN");
  if (!draft || draft.target.targetAmount <= 0) {
    return (
      <p role="status" className="rounded-3xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500">
        Choose a goal, an amount and the dates to see what you would save each period.
      </p>
    );
  }

  const state = scheduleState(draft, 0, { y: today.y, m: today.m, d: today.d });
  const unit = FREQUENCY_UNIT[draft.frequency.type];
  const isStepUp = draft.challengeType === "incremental";
  const first = state.rows[0];
  const last = state.rows.at(-1);
  const shown = state.rows.length > SHOWN + 1 ? [...state.rows.slice(0, SHOWN), null, last] : state.rows;
  const share = goal && goal.remainingAmount > 0 ? Math.min(100, Math.round((draft.target.targetAmount / goal.remainingAmount) * 100)) : null;

  return (
    <div className="space-y-4">
      <section aria-labelledby="ask-title" className="rounded-3xl bg-slate-950 p-6 text-white">
        <h2 id="ask-title" className="text-sm text-slate-300">
          {isStepUp ? `Start with ${money(first?.amount ?? 0)} and build up to ${money(last?.amount ?? 0)}` : `To save ${money(draft.target.targetAmount)}, put aside`}
        </h2>
        {!isStepUp && (
          <p className="mt-2 break-words text-3xl font-bold tracking-tight sm:text-4xl" aria-live="polite">
            {money(state.perPeriod)}
            <span className="ml-1 text-base font-medium text-slate-300">every {unit}</span>
          </p>
        )}
        {isStepUp && (
          <p className="mt-2 break-words text-3xl font-bold tracking-tight sm:text-4xl" aria-live="polite">
            {money(draft.target.targetAmount)}
            <span className="ml-1 text-base font-medium text-slate-300">in total</span>
          </p>
        )}
        <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-white/10 pt-4 text-sm">
          <div>
            <dt className="text-xs text-slate-400">Saving periods</dt>
            <dd className="mt-0.5 font-bold">{state.periods}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-400">First deposit</dt>
            <dd className="mt-0.5 font-bold">{first ? dayText(first.day) : "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-400">Finish by</dt>
            <dd className="mt-0.5 font-bold">{formatDay(`${draft.endDate}T00:00:00Z`)}</dd>
          </div>
        </dl>
      </section>

      {goal && (
        <section aria-labelledby="goal-title" className="rounded-3xl border border-slate-200 bg-white p-6">
          <h2 id="goal-title" className="text-base font-bold text-slate-950">
            What it does for your goal
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            {goal.remainingAmount > 0 ? (
              <>
                {goal.name} still needs <strong className="text-slate-950">{money(goal.remainingAmount)}</strong>. Finishing this challenge would cover{" "}
                <strong className="text-slate-950">{share}%</strong> of that.
              </>
            ) : (
              <>{goal.name} has reached its target.</>
            )}
          </p>
          {share !== null && (
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
              <div className="h-full rounded-full bg-blue-600" style={{ width: `${share}%` }} />
            </div>
          )}
        </section>
      )}

      <section aria-labelledby="plan-title" className="rounded-3xl border border-slate-200 bg-white p-6">
        <h2 id="plan-title" className="flex items-center gap-2 text-base font-bold text-slate-950">
          <CalendarDays className="h-4 w-4 text-slate-500" aria-hidden="true" />
          Your saving schedule
        </h2>
        <ol className="mt-3 divide-y divide-slate-100 text-sm">
          {shown.map((row, index) =>
            row ? (
              <li key={row.position} className="flex justify-between gap-3 py-2">
                <span className="text-slate-600">{dayText(row.day)}</span>
                <span className="font-semibold text-slate-950">{money(row.amount)}</span>
              </li>
            ) : (
              <li key={`gap-${index}`} className="py-2 text-slate-400" aria-label="More periods in between">
                …
              </li>
            )
          )}
        </ol>
        <p className="mt-3 text-xs leading-5 text-slate-500">
          Record each deposit on the goal as you save. A period counts as saved once your total reaches it. SmartBudget does not move money.
        </p>
      </section>
    </div>
  );
};

export default ChallengePreview;
