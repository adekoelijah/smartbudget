import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import Field from "../../../../components/ui/Field";
import { BUTTON } from "../../../../components/ui/buttonStyles";
import useSavingsChallenges from "../../../../hooks/useSavingsChallenges";
import useSavingsGoals from "../../../../hooks/useSavingsGoals";
import { formatTyped } from "../SavingsGoals/createGoalForm";
import { makeMoney } from "../SavingsGoals/goalView";
import { getMoneyActions } from "../SavingsGoals/ledgerForm";
import ChallengePreview from "./ChallengePreview";
import { CREATE_TYPES, LENGTHS, STARTERS, applyStarter, draftChallenge, endDateFor, lengthInDays, newForm, parseForm, repeatForm, targetSuggestions } from "./challengeForm";
import { FREQUENCIES, todayOf, toDateInput } from "./challengeView";

const CHALLENGES_PATH = "/app/smart-save/challenges";
const INPUT =
  "mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100 aria-[invalid=true]:border-red-400";
const CHIP =
  "min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-blue-600";

const CreateChallengePage = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const goalsState = useSavingsGoals();
  const { challenges, create } = useSavingsChallenges();
  const [edited, setEdited] = useState(null);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [saving, setSaving] = useState(false);
  const [now] = useState(() => new Date());

  // Repeating copies an earlier challenge, but only once the list has loaded.
  const repeating = challenges?.find(({ _id }) => _id === params.get("repeat"));
  const base = repeating ? repeatForm(repeating, now) : newForm(now);
  const values = edited ?? base;
  const set = (changes) => {
    setEdited((current) => ({ ...(current ?? base), ...changes }));
    setErrors((current) => Object.fromEntries(Object.entries(current).filter(([name]) => !(name in changes))));
  };

  const goals = (goalsState.goals ?? []).filter((goal) => goal.currency === "NGN" && getMoneyActions(goal).canDeposit);
  const goal = goals.find(({ id }) => id === values.goalId);
  const draft = draftChallenge(values);
  const isStepUp = values.challengeType === "incremental";
  const today = todayOf(now);
  const days = values.endDate >= values.startDate ? lengthInDays(values.startDate, values.endDate) : 0;
  const money = makeMoney("NGN");

  const submit = async (event) => {
    event.preventDefault();
    const result = parseForm(values, now);
    setErrors(result.errors);
    if (!result.isValid) return;

    setSaving(true);
    setSubmitError("");

    try {
      const { startError } = await create(result.payload, { startNow: result.startNow });
      navigate(CHALLENGES_PATH, { state: { notice: startError } });
    } catch (error) {
      setSubmitError(error.message);
      setSaving(false);
    }
  };

  return (
    <div className="min-h-full bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <Link to={CHALLENGES_PATH} className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-blue-700 hover:underline">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Savings challenges
        </Link>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">{repeating ? "Try again" : "New challenge"}</h1>
        <p className="mt-1 text-sm text-slate-500">Pick a goal and a deadline. The plan beside the form shows what you would save each period.</p>

        {goalsState.loadError && (
          <p role="alert" className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            We could not load your goals. {goalsState.loadError}{" "}
            <button type="button" onClick={goalsState.reload} className="font-semibold underline">
              Try again
            </button>
          </p>
        )}

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
          <form onSubmit={submit} noValidate className="rounded-3xl border border-slate-200 bg-white p-6">
            <fieldset disabled={saving} className="space-y-5">
              <legend className="sr-only">Challenge details</legend>

              <fieldset>
                <legend className="text-sm font-semibold text-slate-700">Start from</legend>
                <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
                  {STARTERS.map((starter) => (
                    <label
                      key={starter.id}
                      className="cursor-pointer rounded-2xl border border-slate-200 bg-white p-3 has-[:checked]:border-blue-600 has-[:checked]:bg-blue-50 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-blue-600"
                    >
                      <input type="radio" name="starter" value={starter.id} checked={values.starter === starter.id} onChange={() => set(applyStarter(values, starter, now))} className="sr-only" />
                      <span className="block text-sm font-bold text-slate-900">{starter.name}</span>
                      <span className="block text-xs text-slate-500">{starter.blurb}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <Field label="Which goal is this for?" error={errors.goalId} hint="Money you add to this goal while the challenge runs counts towards it.">
                {(props) => (
                  <select {...props} className={INPUT} value={values.goalId} onChange={(event) => set({ goalId: event.target.value })}>
                    <option value="">Choose a goal</option>
                    {goals.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name} · {money(item.remainingAmount)} to go
                      </option>
                    ))}
                  </select>
                )}
              </Field>
              {goalsState.goals && goals.length === 0 && (
                <p className="-mt-3 text-sm text-slate-600">
                  You need an open goal first.{" "}
                  <Link to="/app/smart-save/goals/new" className="font-semibold text-blue-700 underline">
                    Create a goal
                  </Link>
                </p>
              )}

              <Field label="Name" error={errors.name}>
                {(props) => <input {...props} className={INPUT} value={values.name} maxLength={120} placeholder="December push" autoComplete="off" onChange={(event) => set({ name: event.target.value })} />}
              </Field>

              <Field label="Type" hint={CREATE_TYPES.find(({ id }) => id === values.challengeType)?.help}>
                {(props) => (
                  <select {...props} className={INPUT} value={values.challengeType} onChange={(event) => set({ challengeType: event.target.value })}>
                    {CREATE_TYPES.map(({ id, label }) => (
                      <option key={id} value={id}>
                        {label}
                      </option>
                    ))}
                  </select>
                )}
              </Field>

              {isStepUp ? (
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="First amount (₦)" error={errors.startingAmount}>
                    {(props) => <input {...props} className={INPUT} inputMode="decimal" value={values.startingAmount} placeholder="1,000" autoComplete="off" onChange={(event) => set({ startingAmount: formatTyped(event.target.value) })} />}
                  </Field>
                  <Field label="Add each period (₦)" error={errors.incrementAmount} hint={draft?.target.targetAmount > 0 ? `Adds up to ${money(draft.target.targetAmount)}.` : undefined}>
                    {(props) => <input {...props} className={INPUT} inputMode="decimal" value={values.incrementAmount} placeholder="500" autoComplete="off" onChange={(event) => set({ incrementAmount: formatTyped(event.target.value) })} />}
                  </Field>
                </div>
              ) : (
                <div>
                  <Field label="Target amount (₦)" error={errors.targetAmount}>
                    {(props) => <input {...props} className={INPUT} inputMode="decimal" value={values.targetAmount} placeholder="40,000" autoComplete="off" onChange={(event) => set({ targetAmount: formatTyped(event.target.value) })} />}
                  </Field>
                  {goal && goal.remainingAmount > 0 && (
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span className="text-xs text-slate-500">Of what {goal.name} still needs:</span>
                      {targetSuggestions(goal.remainingAmount).map(({ percent, amount }) => (
                        <button key={percent} type="button" className={CHIP} onClick={() => set({ targetAmount: formatTyped(String(amount)) })}>
                          {percent === 100 ? "All" : `${percent}%`} · {money(amount)}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="How often" >
                  {(props) => (
                    <select {...props} className={INPUT} value={values.frequency} onChange={(event) => set({ frequency: event.target.value })}>
                      {FREQUENCIES.map(({ id, label }) => (
                        <option key={id} value={id}>
                          {label}
                        </option>
                      ))}
                    </select>
                  )}
                </Field>
                <Field label="Starts" error={errors.startDate}>
                  {(props) => (
                    <input
                      {...props}
                      type="date"
                      className={INPUT}
                      min={toDateInput(now)}
                      value={values.startDate}
                      onChange={(event) => set({ startDate: event.target.value, endDate: values.endDate < event.target.value ? event.target.value : values.endDate })}
                    />
                  )}
                </Field>
              </div>

              <div>
                <Field label={`Ends${days > 0 ? ` · ${days} ${days === 1 ? "day" : "days"} long` : ""}`} error={errors.endDate}>
                  {(props) => <input {...props} type="date" className={INPUT} min={values.startDate} value={values.endDate} onChange={(event) => set({ endDate: event.target.value })} />}
                </Field>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="text-xs text-slate-500">Length:</span>
                  {LENGTHS.map((length) => (
                    <button key={length} type="button" className={CHIP} aria-pressed={days === length} onClick={() => set({ endDate: endDateFor(values.startDate, length) })}>
                      {length} days
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center gap-3 text-sm text-slate-700">
                <input type="checkbox" checked={values.startNow} onChange={(event) => set({ startNow: event.target.checked })} className="h-4 w-4 accent-blue-600" />
                Start this challenge now
              </label>
            </fieldset>

            {submitError && (
              <p role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">
                {submitError}
              </p>
            )}

            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <Link to={CHALLENGES_PATH} className={BUTTON.secondary}>
                Cancel
              </Link>
              <button type="submit" disabled={saving} className={BUTTON.primary}>
                {saving ? "Creating…" : "Create challenge"}
              </button>
            </div>
          </form>

          <ChallengePreview draft={draft} goal={goal} today={today} />
        </div>
      </div>
    </div>
  );
};

export default CreateChallengePage;
