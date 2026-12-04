import { useState } from "react";

import Dialog from "../../../../components/ui/Dialog";
import { DIFFICULTIES, FREQUENCIES, TYPES, newForm, parseForm, toDateInput } from "./challengeView";
import { BUTTON } from "../../../../components/ui/buttonStyles";

const INPUT =
  "mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100 aria-[invalid=true]:border-red-400";

const Field = ({ name, label, hint, error, children }) => (
  <div>
    <label htmlFor={`challenge-${name}`} className="text-sm font-semibold text-slate-800">
      {label}
    </label>
    {children({
      id: `challenge-${name}`,
      name,
      className: INPUT,
      "aria-invalid": Boolean(error),
      "aria-describedby": error || hint ? `challenge-${name}-note` : undefined,
    })}
    {(error || hint) && (
      <p id={`challenge-${name}-note`} className={`mt-1 text-xs leading-5 ${error ? "text-red-600" : "text-slate-500"}`}>
        {error || hint}
      </p>
    )}
  </div>
);

const toOptions = (items) =>
  items.map(({ id, label }) => (
    <option key={id} value={id}>
      {label}
    </option>
  ));

const LEVELS = DIFFICULTIES.map((id) => ({ id, label: id[0].toUpperCase() + id.slice(1) }));

const CreateChallengeModal = ({ onClose, onCreate }) => {
  const [form, setForm] = useState(() => newForm());
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [saving, setSaving] = useState(false);

  const change = (event) => {
    const { name, type, checked, value } = event.target;
    setForm((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  };

  const submit = async (event) => {
    event.preventDefault();

    const result = parseForm(form);
    setErrors(result.errors);
    if (!result.isValid) return;

    setSaving(true);
    setSubmitError("");

    try {
      await onCreate(result.payload, { startNow: result.startNow });
    } catch (error) {
      setSubmitError(error.message);
      setSaving(false);
    }
  };

  const input = (name, label, attributes) => (
    <Field name={name} label={label} error={errors[name]}>
      {(props) => <input {...props} {...attributes} value={form[name]} onChange={change} />}
    </Field>
  );
  const amount = (name, label, placeholder = "₦0") =>
    input(name, label, { inputMode: "decimal", autoComplete: "off", placeholder });
  const select = (name, label, options, hint) => (
    <Field name={name} label={label} hint={hint}>
      {(props) => (
        <select {...props} value={form[name]} onChange={change}>
          {toOptions(options)}
        </select>
      )}
    </Field>
  );

  return (
    <Dialog title="New challenge" onClose={onClose} locked={saving}>
      <form onSubmit={submit} noValidate className="mt-5">
        <fieldset disabled={saving} className="space-y-4">
          {input("name", "Name", { maxLength: 120, placeholder: "December no-spend" })}
          {select("challengeType", "Type", TYPES, TYPES.find(({ id }) => id === form.challengeType)?.help)}
          {amount("targetAmount", "Target amount")}
          {form.challengeType === "percentage" && amount("percentage", "Percentage of income", "10")}
          {form.challengeType === "incremental" && (
            <div className="grid gap-4 sm:grid-cols-2">
              {amount("startingAmount", "First amount")}
              {amount("incrementAmount", "Add each period")}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            {select("frequency", "How often", FREQUENCIES)}
            {select("difficulty", "Difficulty", LEVELS)}
            {input("startDate", "Starts", { type: "date" })}
            {input("endDate", "Ends", { type: "date", min: form.startDate || toDateInput(new Date()) })}
          </div>

          <Field name="description" label="Notes (optional)">
            {(props) => (
              <textarea
                {...props}
                rows={3}
                maxLength={1000}
                value={form.description}
                onChange={change}
                className={`${INPUT} py-2.5`}
              />
            )}
          </Field>

          {[
            ["startNow", "Start this challenge now"],
            ["allowEarlyCompletion", "Let me mark it complete before reaching the target"],
          ].map(([name, label]) => (
            <label key={name} className="flex items-center gap-3 text-sm text-slate-700">
              <input type="checkbox" name={name} checked={form[name]} onChange={change} className="h-4 w-4 accent-blue-600" />
              {label}
            </label>
          ))}
        </fieldset>

        {submitError && (
          <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">
            {submitError}
          </p>
        )}

        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={saving} className={BUTTON.secondary}>
            Close
          </button>
          <button type="submit" disabled={saving} className={BUTTON.primary}>
            {saving ? "Creating..." : "Create challenge"}
          </button>
        </div>
      </form>
    </Dialog>
  );
};

export default CreateChallengeModal;
