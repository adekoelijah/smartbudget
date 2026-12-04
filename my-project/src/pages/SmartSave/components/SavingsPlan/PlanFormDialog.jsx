import { useState } from "react";
import { Link } from "react-router-dom";

import Dialog from "../../../../components/ui/Dialog";
import { BUTTON } from "../../../../components/ui/buttonStyles";
import { formatSavingsCurrency } from "../../../../utils/smartSave/savingsFormatters";
import { formatDay } from "../SavingsForecast/forecast";
import { readAmount } from "../SavingsGoals/goalForm";
import { parsePlanForm, toFormValues, usesMonthDay, usesWeekDay } from "./planForm";
import { FREQUENCIES, WEEK_DAYS, amountFor, assessPlan, hasEditableSchedule } from "./planView";

const INPUT =
  "mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100 aria-[invalid=true]:border-red-400";

const MONTH = { month: "short", year: "numeric" };

const Field = ({ name, label, error, children }) => (
  <div className="min-w-0">
    <label htmlFor={`plan-${name}`} className="text-sm font-semibold text-slate-800">{label}</label>
    {children({
      id: `plan-${name}`,
      name,
      className: INPUT,
      "aria-invalid": Boolean(error),
      "aria-describedby": error ? `plan-${name}-error` : undefined,
    })}
    {error && <p id={`plan-${name}-error`} className="mt-1 text-xs text-red-600">{error}</p>}
  </div>
);

// The target date is stored as midnight UTC of the day the user picked.
const toDay = (value) => {
  const date = new Date(value);
  return { y: date.getUTCFullYear(), m: date.getUTCMonth(), d: date.getUTCDate() };
};

// What the amount means for the goal's date, shown while typing.
const Preview = ({ values, goal, today, onUse }) => {
  const money = (value) => formatSavingsCurrency(value, goal.currency);
  const amount = readAmount(values.amount) ?? 0;
  const { kind, required, finishDay } = assessPlan({ goal, frequency: values.frequency, amount }, today);
  const suggestion = required > 0 ? amountFor(values.frequency, required) : 0;
  const per = FREQUENCIES.find(({ id }) => id === values.frequency).label.toLowerCase();

  return (
    <div role="status" className="rounded-2xl bg-slate-50 p-3.5 text-sm leading-6 text-slate-700">
      <p>
        {money(Math.max(0, goal.target - goal.saved))} left to save
        {goal.targetDate && ` by ${formatDay(toDay(goal.targetDate))}`}.
      </p>
      {kind === "covers" && (
        <p className="font-semibold text-emerald-700">
          This amount gets you there{finishDay && `, around ${formatDay(finishDay, MONTH)}`}.
        </p>
      )}
      {kind === "overdue" && <p className="font-semibold text-red-700">The target date has passed.</p>}
      {suggestion > 0 && kind !== "covers" && (
        <p className="flex flex-wrap items-center gap-x-2">
          <span>On time needs about {money(suggestion)} {per}.</span>
          <button type="button" onClick={() => onUse(String(suggestion))} className="min-h-9 font-bold text-blue-700 underline underline-offset-2">
            Use this amount
          </button>
        </p>
      )}
    </div>
  );
};

// Creates a plan for one of `goals`, or edits `plan` when one is given.
// `prefill` replaces the starting values of some fields.
const PlanFormDialog = ({ plan, goals = [], prefill, today, onClose, onSubmit }) => {
  const [values, setValues] = useState(() => {
    const initial = toFormValues(plan);
    const only = !plan && goals.length === 1 && { goalId: goals[0].id, name: `${goals[0].name} plan` };
    return { ...initial, ...only, ...prefill };
  });
  const [startNow, setStartNow] = useState(true);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [saving, setSaving] = useState(false);

  const goal = plan?.goal ?? goals.find(({ id }) => id === values.goalId);
  const schedule = !plan || hasEditableSchedule(plan);
  const title = plan ? "Edit plan" : "New saving plan";

  // Saving reloads the list, which removes the chosen goal from `goals`.
  if (!plan && goals.length === 0 && !saving) {
    return (
      <Dialog title={title} onClose={onClose}>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          Every unfinished goal already has a plan, or you have none yet. Create a goal first, then add a plan for it.
        </p>
        <div className="mt-6 flex justify-end">
          <Link to="/app/smart-save/goals" className={BUTTON.primary}>Go to goals</Link>
        </div>
      </Dialog>
    );
  }

  const set = (name, value) => {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  };

  const change = ({ target: { name, value } }) => {
    set(name, value);
    // Suggest a name until the user writes their own.
    const picked = name === "goalId" && goals.find(({ id }) => id === value);
    if (picked && (!values.name || values.name === `${goal?.name} plan`)) set("name", `${picked.name} plan`);
  };

  const submit = async (event) => {
    event.preventDefault();

    const result = parsePlanForm(values, { plan, startNow });
    setErrors(result.errors);
    if (!result.isValid) return;

    setSaving(true);
    setSubmitError("");

    try {
      await onSubmit(result.payload);
      onClose();
    } catch (error) {
      setSubmitError(error.message);
      setSaving(false);
    }
  };

  const input = (name, label, attributes) => (
    <Field name={name} label={label} error={errors[name]}>
      {(props) => <input {...props} {...attributes} value={values[name]} onChange={change} />}
    </Field>
  );
  const select = (name, label, options) => (
    <Field name={name} label={label} error={errors[name]}>
      {(props) => (
        <select {...props} value={values[name]} onChange={change}>
          {options.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
        </select>
      )}
    </Field>
  );
  const goalOptions = [{ id: "", label: "Choose a goal" }, ...goals.map(({ id, name }) => ({ id, label: name }))];
  const dayOptions = WEEK_DAYS.map((day) => ({ id: day, label: day[0].toUpperCase() + day.slice(1) }));

  return (
    <Dialog title={title} onClose={onClose} locked={saving}>
      <form onSubmit={submit} noValidate className="mt-5">
        <fieldset disabled={saving} className="space-y-4">
          {plan ? <p className="break-words text-sm text-slate-500">For {plan.goal.name}</p> : select("goalId", "Goal", goalOptions)}
          {input("name", "Plan name", { maxLength: 100, autoComplete: "off" })}

          {schedule ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                {input("amount", `Amount each time (${goal?.currency ?? "NGN"})`, { inputMode: "decimal", autoComplete: "off", placeholder: "0" })}
                {select("frequency", "How often", FREQUENCIES)}
              </div>
              {usesWeekDay(values.frequency) && select("dayOfWeek", "Day of the week", dayOptions)}
              {usesMonthDay(values.frequency) && input("dayOfMonth", "Day of the month", { type: "number", min: 1, max: 31 })}
              {goal && <Preview values={values} goal={goal} today={today} onUse={(amount) => set("amount", amount)} />}
            </>
          ) : (
            <p className="rounded-2xl bg-slate-50 p-3.5 text-sm leading-6 text-slate-600">
              This plan uses a schedule that cannot be changed here. You can still rename it or edit its notes.
            </p>
          )}

          <Field name="description" label="Notes (optional)">
            {(props) => <textarea {...props} rows={2} maxLength={500} value={values.description} onChange={change} className={`${INPUT} py-2.5`} />}
          </Field>

          {!plan && (
            <label className="flex min-h-10 items-center gap-3 text-sm font-semibold text-slate-800">
              <input type="checkbox" checked={startNow} onChange={(event) => setStartNow(event.target.checked)} className="h-5 w-5 accent-blue-600" />
              Start this plan now
            </label>
          )}
        </fieldset>

        {submitError && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{submitError}</p>}

        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={saving} className={BUTTON.secondary}>Close</button>
          <button type="submit" disabled={saving} className={BUTTON.primary}>
            {saving ? "Saving..." : plan ? "Save changes" : "Create plan"}
          </button>
        </div>
      </form>
    </Dialog>
  );
};

export default PlanFormDialog;
