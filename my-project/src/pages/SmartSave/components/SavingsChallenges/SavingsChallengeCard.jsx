import { formatSavingsCurrency } from "../../../../utils/smartSave/savingsFormatters";
import ProgressRing from "../SavingsGoals/ProgressRing";
import { STATUS_META, amountPerPeriod, availableActions, describeTiming, typeLabel } from "./challengeView";
import { BUTTON } from "../../../../components/ui/buttonStyles";
import { ACTIONS } from "./actions";

// Only quick, reversible actions appear on the card. The rest need confirming.
const QUICK = ["activate", "pause", "resume"];

const SavingsChallengeCard = ({ challenge, busy, onOpen, onAction }) => {
  const status = STATUS_META[challenge.status] ?? STATUS_META.draft;
  const money = (value) => formatSavingsCurrency(value, challenge.currency || "NGN");
  const pace = amountPerPeriod(challenge);
  const quick = availableActions(challenge).find((action) => QUICK.includes(action));

  return (
    <li className="flex flex-col rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start gap-4">
        <ProgressRing
          value={challenge.progress?.percentage}
          label={`${challenge.name} progress`}
          className="h-16 w-16"
          trackClassName="stroke-slate-100"
          barClassName={status.bar}
          textClassName="text-sm text-slate-900"
        />
        <div className="min-w-0 flex-1">
          <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${status.badge}`}>
            {status.label}
          </span>
          <h2 className="mt-1.5 break-words text-base font-bold text-slate-950">{challenge.name}</h2>
          <p className="text-xs text-slate-500">
            {typeLabel(challenge.challengeType)} · {describeTiming(challenge)}
          </p>
        </div>
      </div>

      <p className="mt-4 break-words text-sm text-slate-500">
        <span className="text-lg font-extrabold text-slate-950">{money(challenge.progress?.contributedAmount)}</span>{" "}
        of {money(challenge.target?.targetAmount)}
      </p>
      {pace && (
        <p className="mt-1 text-xs text-slate-500">
          Save {money(pace.amount)} per {pace.unit} to finish on time.
        </p>
      )}

      <div className="mt-auto flex gap-2 pt-5">
        <button
          type="button"
          onClick={onOpen}
          aria-label={`View ${challenge.name}`}
          className={`${BUTTON.secondary} flex-1`}
        >
          Details
        </button>
        {quick && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onAction(challenge, quick)}
            className={`${BUTTON.primary} flex-1`}
          >
            {busy ? "Working..." : ACTIONS[quick].label}
          </button>
        )}
      </div>
    </li>
  );
};

export default SavingsChallengeCard;
