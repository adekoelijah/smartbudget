import { useState } from "react";

import Dialog from "../../../../components/ui/Dialog";
import { BUTTON } from "../../../../components/ui/buttonStyles";
import { makeMoney } from "../SavingsGoals/goalView";
import { ACTIONS } from "./actions";
import { SCHEDULE_META, STATUS_META, availableActions, describeOutcome, describeTiming, effectiveStatus, formatDay, frequencyOf, scheduleOf, typeLabel } from "./challengeView";

const STATE_LABEL = { paid: "Saved", due: "Due now", missed: "Missed", upcoming: "Upcoming" };
const STATE_CLASS = { paid: "text-emerald-700", due: "text-amber-700", missed: "text-red-700", upcoming: "text-slate-500" };

const ChallengeDetailsModal = ({ challenge, goal, busy, onClose, onAction, onRepeat }) => {
  const [pending, setPending] = useState(null);
  const [error, setError] = useState("");

  const status = effectiveStatus(challenge);
  const meta = STATUS_META[status] ?? STATUS_META.draft;
  const money = makeMoney(challenge.currency || "NGN");
  const { target = {}, progress = {} } = challenge;
  const schedule = scheduleOf(challenge);
  const outcome = describeOutcome(challenge, money);
  const showSchedule = schedule.rows.length > 0 && ["draft", "active", "paused"].includes(status);

  const rows = [
    ["Saved", money(progress.contributedAmount ?? 0)],
    ["Target", money(target.targetAmount ?? 0)],
    goal && ["Saving towards", goal.name],
    ["Type", typeLabel(challenge.challengeType)],
    challenge.challengeType === "incremental" && ["First amount", money(target.startingAmount ?? 0)],
    challenge.challengeType === "incremental" && ["Added each period", money(target.incrementAmount ?? 0)],
    ["How often", frequencyOf(challenge)?.label ?? "Custom"],
    ["Dates", `${formatDay(challenge.startDate)} to ${formatDay(challenge.endDate)}`],
    ["Time", describeTiming(challenge)],
  ].filter(Boolean);

  const run = async (action) => {
    setError("");

    try {
      await onAction(challenge, action);
      setPending(null);
      if (action === "delete") onClose();
    } catch (actionError) {
      setError(actionError.message);
      setPending(null);
    }
  };

  return (
    <Dialog title={challenge.name} onClose={onClose} locked={busy}>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badge}`}>{meta.label}</span>
        {status === "active" && schedule.status !== "not_started" && (
          <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${SCHEDULE_META[schedule.status].className}`}>
            {SCHEDULE_META[schedule.status].label}
          </span>
        )}
      </div>

      {outcome && <p className="mt-3 rounded-2xl bg-slate-50 p-3 text-sm leading-6 text-slate-700">{outcome}</p>}
      {challenge.description && <p className="mt-3 whitespace-pre-line break-words text-sm leading-6 text-slate-600">{challenge.description}</p>}

      <dl className="mt-4 divide-y divide-slate-100 border-y border-slate-100">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 py-2.5 text-sm">
            <dt className="text-slate-500">{label}</dt>
            <dd className="min-w-0 break-words text-right font-semibold text-slate-900">{value}</dd>
          </div>
        ))}
      </dl>

      {showSchedule && (
        <section aria-labelledby="schedule-title" className="mt-5">
          <h3 id="schedule-title" className="text-sm font-bold text-slate-950">
            Saving schedule
          </h3>
          <div className="mt-2 max-h-56 overflow-auto rounded-2xl border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th scope="col" className="px-3 py-2 font-semibold">Starts</th>
                  <th scope="col" className="px-3 py-2 text-right font-semibold">Amount</th>
                  <th scope="col" className="px-3 py-2 text-right font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {schedule.rows.map((row) => (
                  <tr key={row.position}>
                    <th scope="row" className="px-3 py-2 font-medium text-slate-800">
                      {formatDay(Date.UTC(row.day.y, row.day.m, row.day.d))}
                    </th>
                    <td className="px-3 py-2 text-right text-slate-800">{money(row.amount)}</td>
                    <td className={`px-3 py-2 text-right font-semibold ${STATE_CLASS[row.state]}`}>{STATE_LABEL[row.state]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs leading-5 text-slate-500">Amounts add up over time: a period counts as saved once your total reaches it.</p>
        </section>
      )}

      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {pending ? (
        <div role="group" aria-label="Confirm" className="mt-5 rounded-2xl bg-slate-50 p-4">
          <p className="text-sm leading-6 text-slate-700">{ACTIONS[pending].confirm}</p>
          <div className="mt-3 flex flex-wrap justify-end gap-2">
            <button type="button" disabled={busy} onClick={() => setPending(null)} className={BUTTON.secondary}>
              Go back
            </button>
            <button type="button" disabled={busy} onClick={() => run(pending)} className={BUTTON.primary}>
              {busy ? "Working..." : `Yes, ${ACTIONS[pending].label.toLowerCase()}`}
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          {availableActions(challenge).map((action) => (
            <button
              key={action}
              type="button"
              disabled={busy}
              onClick={() => (action === "repeat" ? onRepeat(challenge) : ACTIONS[action].confirm ? setPending(action) : run(action))}
              className={BUTTON[ACTIONS[action].style]}
            >
              {ACTIONS[action].label}
            </button>
          ))}
        </div>
      )}
    </Dialog>
  );
};

export default ChallengeDetailsModal;
