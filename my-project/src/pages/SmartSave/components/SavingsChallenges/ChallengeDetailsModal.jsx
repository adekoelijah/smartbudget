import { useState } from "react";

import { formatSavingsCurrency } from "../../../../utils/smartSave/savingsFormatters";
import Dialog from "../../../../components/ui/Dialog";
import {
  STATUS_META,
  amountPerPeriod,
  availableActions,
  describeTiming,
  formatDay,
  frequencyOf,
  typeLabel,
} from "./challengeView";
import { BUTTON } from "../../../../components/ui/buttonStyles";
import { ACTIONS } from "./actions";

const ChallengeDetailsModal = ({ challenge, busy, onClose, onAction }) => {
  const [pending, setPending] = useState(null);
  const [error, setError] = useState("");

  const status = STATUS_META[challenge.status] ?? STATUS_META.draft;
  const money = (value) => formatSavingsCurrency(value, challenge.currency || "NGN");
  const { target = {}, progress = {}, streak = {} } = challenge;
  const pace = amountPerPeriod(challenge);

  const rows = [
    ["Saved", money(progress.contributedAmount)],
    ["Target", money(target.targetAmount)],
    pace && [`Needed per ${pace.unit}`, money(pace.amount)],
    ["Type", typeLabel(challenge.challengeType)],
    challenge.challengeType === "percentage" && ["Share of income", `${target.percentage}%`],
    challenge.challengeType === "incremental" && ["First amount", money(target.startingAmount)],
    challenge.challengeType === "incremental" && ["Added each period", money(target.incrementAmount)],
    ["How often", frequencyOf(challenge)?.label ?? "Custom"],
    ["Dates", `${formatDay(challenge.startDate)} to ${formatDay(challenge.endDate)}`],
    ["Time", describeTiming(challenge)],
    streak.current > 0 && ["Current streak", streak.current],
    streak.longest > 0 && ["Best streak", streak.longest],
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
      <span className={`mt-2 inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${status.badge}`}>
        {status.label}
      </span>
      {challenge.description && (
        <p className="mt-3 whitespace-pre-line break-words text-sm leading-6 text-slate-600">{challenge.description}</p>
      )}

      <dl className="mt-4 divide-y divide-slate-100 border-y border-slate-100">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 py-2.5 text-sm">
            <dt className="text-slate-500">{label}</dt>
            <dd className="min-w-0 break-words text-right font-semibold text-slate-900">{value}</dd>
          </div>
        ))}
      </dl>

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
              onClick={() => (ACTIONS[action].confirm ? setPending(action) : run(action))}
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
