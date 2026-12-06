import { ArrowLeft } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import Field from "../../../../components/ui/Field";
import { BUTTON } from "../../../../components/ui/buttonStyles";
import useGoalSurplus from "../../../../hooks/useGoalSurplus";
import useSavingsGoals from "../../../../hooks/useSavingsGoals";
import { addEntry } from "../../../../services/savingsGoalService";
import { localDay } from "../SavingsForecast/forecast";
import GoalPreview from "./GoalPreview";
import { MAX_MONTHS, MIN_MONTHS, formatTyped, newCreateValues, parseCreateForm, previewGoal } from "./createGoalForm";
import { analyzeGoal, freeAfterOthers } from "./goalEngine";
import { CATEGORIES, PRIORITIES } from "./goalView";

const GOALS_PATH = "/app/smart-save/goals";
const INPUT =
  "mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100 aria-[invalid=true]:border-red-400";

const CreateGoalPage = () => {
  const navigate = useNavigate();
  const { goals, loading: goalsLoading, loadError, reload, create } = useSavingsGoals();
  const surplusState = useGoalSurplus();
  const [values, setValues] = useState(newCreateValues);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [saving, setSaving] = useState(false);
  // The goal made so far, so a retry after a failed deposit does not make a second one.
  const created = useRef(null);
  const depositKey = useRef(crypto.randomUUID());
  const today = localDay(new Date());

  const change = (name, value) => {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  };

  // What the user's other open goals already need each month.
  const othersNeed = useMemo(
    () =>
      (goals ?? [])
        .filter((goal) => goal.status === "active" && goal.currency === "NGN")
        .map((goal) => analyzeGoal({ target: goal.targetAmount, saved: goal.currentAmount, targetDate: goal.targetDate }, today).required ?? 0),
    // `today` is a new object each render; the calendar day is what matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [goals, today.y, today.m, today.d]
  );

  const goal = previewGoal(values, today);
  const analysis = goal
    ? analyzeGoal(goal, today, surplusState.surplus?.averageSurplus == null ? null : freeAfterOthers(surplusState.surplus.averageSurplus, othersNeed))
    : null;

  const submit = async (event) => {
    event.preventDefault();
    const result = parseCreateForm(values, today);
    setErrors(result.errors);
    if (!result.isValid) return;

    setSaving(true);
    setSubmitError("");

    try {
      created.current ??= await create(result.payload);
      // Money already set aside goes in as a normal entry, so it can be undone like any other.
      if (result.saved > 0) {
        await addEntry(created.current._id ?? created.current.id, { type: "deposit", amount: result.saved, note: "Saved before creating this goal" }, depositKey.current);
      }
      navigate(GOALS_PATH);
    } catch (error) {
      setSubmitError(
        created.current
          ? `Your goal was created, but the amount you had already saved was not recorded. ${error.message ?? ""} Try again, or add the money from the goal.`
          : error.message || "Unable to create the goal."
      );
      setSaving(false);
    }
  };

  const currentMonths = Number(values.months);

  return (
    <div className="min-h-full bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <Link to={GOALS_PATH} className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-blue-700 hover:underline">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Savings goals
        </Link>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">Create a goal</h1>
        <p className="mt-1 text-sm text-slate-500">Change any value and the plan beside it updates straight away.</p>

        {loadError && (
          <p role="alert" className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            We could not load your other goals, so the affordability check may be too optimistic. {loadError}{" "}
            <button type="button" onClick={reload} className="font-semibold underline">
              Try again
            </button>
          </p>
        )}

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
          <form onSubmit={submit} noValidate aria-busy={saving || goalsLoading} className="rounded-3xl border border-slate-200 bg-white p-6">
            <fieldset disabled={saving} className="space-y-5">
              <legend className="sr-only">Goal details</legend>

              <Field label="Goal name" error={errors.name}>
                {(props) => (
                  <input {...props} className={INPUT} value={values.name} maxLength={100} placeholder="New laptop" autoComplete="off" onChange={(e) => change("name", e.target.value)} />
                )}
              </Field>

              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Target amount (₦)" error={errors.target}>
                  {(props) => (
                    <input {...props} className={INPUT} value={values.target} inputMode="decimal" placeholder="1,200,000" autoComplete="off" onChange={(e) => change("target", formatTyped(e.target.value))} />
                  )}
                </Field>
                <Field label="Already saved (₦)" error={errors.saved} hint="Optional. Recorded as a deposit you can undo.">
                  {(props) => (
                    <input {...props} className={INPUT} value={values.saved} inputMode="decimal" placeholder="0" autoComplete="off" onChange={(e) => change("saved", formatTyped(e.target.value))} />
                  )}
                </Field>
              </div>

              <Field label={`Time to reach it: ${currentMonths} ${currentMonths === 1 ? "month" : "months"}`} error={errors.months}>
                {(props) => (
                  <input
                    {...props}
                    type="range"
                    min={MIN_MONTHS}
                    max={MAX_MONTHS}
                    value={values.months}
                    onChange={(e) => change("months", Number(e.target.value))}
                    className="mt-3 h-6 w-full accent-blue-600"
                  />
                )}
              </Field>
              <div className="-mt-3 flex justify-between text-xs text-slate-500" aria-hidden="true">
                <span>{MIN_MONTHS} month</span>
                <span>{MAX_MONTHS} months</span>
              </div>

              <fieldset>
                <legend className="text-sm font-semibold text-slate-700">Priority</legend>
                <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {PRIORITIES.map(({ id, label }) => (
                    <label
                      key={id}
                      className="flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 has-[:checked]:border-blue-600 has-[:checked]:bg-blue-50 has-[:checked]:text-blue-800 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-blue-600"
                    >
                      <input type="radio" name="priority" value={id} checked={values.priority === id} onChange={() => change("priority", id)} className="sr-only" />
                      {label}
                    </label>
                  ))}
                </div>
              </fieldset>

              <Field label="Category">
                {(props) => (
                  <select {...props} className={INPUT} value={values.category} onChange={(e) => change("category", e.target.value)}>
                    {CATEGORIES.map(({ id, label }) => (
                      <option key={id} value={id}>
                        {label}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
            </fieldset>

            {submitError && (
              <p role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">
                {submitError}
              </p>
            )}

            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <Link to={GOALS_PATH} className={BUTTON.secondary}>
                Cancel
              </Link>
              <button type="submit" disabled={saving} className={BUTTON.primary}>
                {saving ? "Saving…" : "Save goal"}
              </button>
            </div>
          </form>

          <GoalPreview analysis={analysis} goal={goal} surplusState={{ ...surplusState, loading: surplusState.loading || goalsLoading }} />
        </div>
      </div>
    </div>
  );
};

export default CreateGoalPage;
