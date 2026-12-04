import { useState } from "react";

import Dialog from "../../../../components/ui/Dialog";
import { BUTTON } from "../../../../components/ui/buttonStyles";
import { formatSavingsCurrency } from "../../../../utils/smartSave/savingsFormatters";
import { localDay, requiredMonthly } from "../SavingsForecast/forecast";
import { parseGoalForm, readAmount, toFormValues, tomorrow } from "./goalForm";
import { CATEGORIES, PRIORITIES } from "./goalView";

const INPUT =
  "mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100 aria-[invalid=true]:border-red-400";

const Field = ({ name, label, error, children }) => (
  <div className="min-w-0">
    <label htmlFor={`goal-${name}`} className="text-sm font-semibold text-slate-800">
      {label}
    </label>
    {children({
      id: `goal-${name}`,
      name,
      className: INPUT,
      "aria-invalid": Boolean(error),
      "aria-describedby": error ? `goal-${name}-error` : undefined,
    })}
    {error && (
      <p id={`goal-${name}-error`} className="mt-1 text-xs text-red-600">
        {error}
      </p>
    )}
  </div>
);

// What the target and date mean in practice, shown while typing.
const Preview = ({ values, goal }) => {
  const target = readAmount(values.targetAmount);
  const saved = goal?.currentAmount ?? 0;
  const monthly =
    target && values.targetDate >= tomorrow()
      ? requiredMonthly({ target, saved, targetDate: values.targetDate }, localDay(new Date()))
      : null;

  return (
    <p role="status" className="min-h-5 text-sm leading-6 text-blue-700">
      {monthly > 0 && `To finish on time, save about ${formatSavingsCurrency(monthly, goal?.currency ?? "NGN")} a month.`}
    </p>
  );
};

// Creates a goal, or edits `goal` when one is given.
const GoalFormModal = ({ goal, onClose, onSubmit }) => {
  const [values, setValues] = useState(() => toFormValues(goal));
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [saving, setSaving] = useState(false);

  const change = ({ target: { name, value } }) => {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  };

  const submit = async (event) => {
    event.preventDefault();

    const result = parseGoalForm(values, goal);
    setErrors(result.errors);
    if (!result.isValid) return;
    if (Object.keys(result.payload).length === 0) return onClose();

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
  const amount = (name, label) => input(name, label, { inputMode: "decimal", autoComplete: "off", placeholder: "0" });
  const select = (name, label, options) => (
    <Field name={name} label={label}>
      {(props) => (
        <select {...props} value={values[name]} onChange={change}>
          {options.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  );

  const currency = goal?.currency ?? "NGN";
  const per = goal && goal.frequency !== "monthly" ? `${goal.frequency} saving` : "monthly saving";

  return (
    <Dialog title={goal ? "Edit goal" : "New savings goal"} onClose={onClose} locked={saving}>
      <form onSubmit={submit} noValidate className="mt-5">
        <fieldset disabled={saving} className="space-y-4">
          {input("name", "What are you saving for?", { maxLength: 100, placeholder: "New laptop" })}
          <div className="grid gap-4 sm:grid-cols-2">
            {amount("targetAmount", `Target amount (${currency})`)}
            {input("targetDate", "Target date", { type: "date", min: tomorrow() })}
          </div>
          <Preview values={values} goal={goal} />
          <div className="grid gap-4 sm:grid-cols-2">
            {select("category", "Category", CATEGORIES)}
            {select("priority", "Priority", PRIORITIES)}
          </div>
          {amount("plannedAmount", `Planned ${per} (optional)`)}
          <Field name="description" label="Notes (optional)">
            {(props) => (
              <textarea {...props} rows={3} maxLength={500} value={values.description} onChange={change} className={`${INPUT} py-2.5`} />
            )}
          </Field>
        </fieldset>

        {submitError && (
          <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">
            {submitError}
          </p>
        )}

        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={saving} className={BUTTON.secondary}>
            Cancel
          </button>
          <button type="submit" disabled={saving} className={BUTTON.primary}>
            {saving ? "Saving..." : goal ? "Save changes" : "Create goal"}
          </button>
        </div>
      </form>
    </Dialog>
  );
};

export default GoalFormModal;
