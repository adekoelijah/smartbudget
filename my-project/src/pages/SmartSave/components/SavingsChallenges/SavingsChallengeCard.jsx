import { Plus, RotateCcw } from "lucide-react";

import { BUTTON } from "../../../../components/ui/buttonStyles";
import ProgressRing from "../SavingsGoals/ProgressRing";
import { makeMoney } from "../SavingsGoals/goalView";
import { ACTIONS } from "./actions";
import { SCHEDULE_META, STATUS_META, availableActions, daysLeft, describeOutcome, describeTiming, effectiveStatus, formatDay, scheduleOf, typeLabel } from "./challengeView";
import { FREQUENCY_UNIT } from "./challengeSchedule";

// Only quick, reversible actions appear on the card. The rest need confirming in the details.
const QUICK = ["activate", "resume"];

const Row = ({ label, children }) => (
  <div className="flex items-center justify-between gap-3 py-2.5">
    <dt className="text-slate-500">{label}</dt>
    <dd className="min-w-0 text-right font-semibold text-slate-950">{children}</dd>
  </div>
);

// `goal` is the goal this challenge saves towards, or undefined if it has none.
const SavingsChallengeCard = ({ challenge, goal, canAdd, busy, onOpen, onAction, onAdd, onRepeat }) => {
  const status = effectiveStatus(challenge);
  const meta = STATUS_META[status] ?? STATUS_META.draft;
  const money = makeMoney(challenge.currency || "NGN");
  const isActive = status === "active";
  const schedule = isActive ? scheduleOf(challenge) : null;
  const scheduleBadge = schedule ? SCHEDULE_META[schedule.status] : null;
  const outcome = describeOutcome(challenge, money);
  const quick = availableActions(challenge).find((action) => QUICK.includes(action));
  const canRepeat = availableActions(challenge).includes("repeat");
  const left = daysLeft(challenge);
  const unit = FREQUENCY_UNIT[challenge.frequency?.type] ?? "period";

  return (
    <li className="flex flex-col rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start gap-4">
        <ProgressRing
          value={challenge.progress?.percentage}
          label={`${challenge.name} progress`}
          className="h-14 w-14 shrink-0"
          trackClassName="stroke-slate-100"
          barClassName={meta.bar}
          textClassName="text-xs text-slate-900"
        />
        <div className="min-w-0 flex-1">
          <h2 className="break-words text-base font-bold text-slate-950">{challenge.name}</h2>
          <p className="mt-0.5 truncate text-xs text-slate-500">
            {goal ? `Saving towards ${goal.name}` : typeLabel(challenge.challengeType)}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <span className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${meta.badge}`}>{meta.label}</span>
            {scheduleBadge && schedule.status !== "not_started" && (
              <span className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${scheduleBadge.className}`}>{scheduleBadge.label}</span>
            )}
          </div>
        </div>
      </div>

      <p className="mt-5 break-words text-2xl font-bold tracking-tight text-slate-950">
        {money(challenge.progress?.contributedAmount ?? 0)}
        <span className="ml-1.5 text-sm font-medium text-slate-500">of {money(challenge.target?.targetAmount ?? 0)}</span>
      </p>

      {outcome ? (
        <p className="mt-4 rounded-2xl bg-slate-50 p-3 text-sm leading-6 text-slate-700">{outcome}</p>
      ) : (
        <dl className="mt-4 divide-y divide-slate-100 rounded-2xl bg-slate-50 px-4 text-sm">
          {schedule && schedule.status !== "not_started" && (
            <Row label="Due now">
              {schedule.dueNow > 0 ? (
                <span className="text-amber-700">{money(schedule.dueNow)}</span>
              ) : (
                <span className="text-emerald-700">Up to date</span>
              )}
            </Row>
          )}
          {schedule?.nextAmount != null && (
            <Row label={`Next ${unit}`}>
              {money(schedule.nextAmount)} <span className="font-normal text-slate-500">on {formatDay(Date.UTC(schedule.nextDay.y, schedule.nextDay.m, schedule.nextDay.d))}</span>
            </Row>
          )}
          <Row label="Time left">
            <span className={isActive && left <= 3 ? "text-amber-700" : undefined}>{describeTiming(challenge)}</span>
          </Row>
        </dl>
      )}

      {!goal && !outcome && (
        <p className="mt-3 text-xs leading-5 text-slate-500">
          This challenge is not linked to a goal, so money you record does not count towards it.
        </p>
      )}

      <div className="mt-auto flex flex-wrap gap-2 pt-5">
        <button type="button" onClick={onOpen} aria-label={`View details of ${challenge.name}`} className={`${BUTTON.secondary} flex-1`}>
          Details
        </button>
        {isActive && canAdd && (
          <button type="button" disabled={busy} onClick={() => onAdd(challenge)} aria-label={`Add savings to ${challenge.name}`} className={`${BUTTON.primary} flex-1`}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add savings
          </button>
        )}
        {quick && (
          <button type="button" disabled={busy} onClick={() => onAction(challenge, quick)} className={`${BUTTON.primary} flex-1`}>
            {busy ? "Working..." : ACTIONS[quick].label}
          </button>
        )}
        {canRepeat && (
          <button type="button" onClick={() => onRepeat(challenge)} className={`${BUTTON.primary} flex-1`}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            {ACTIONS.repeat.label}
          </button>
        )}
      </div>
    </li>
  );
};

export default SavingsChallengeCard;
