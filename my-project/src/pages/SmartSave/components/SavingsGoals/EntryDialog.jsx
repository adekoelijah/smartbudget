import { useId, useRef, useState } from "react";

import Dialog from "../../../../components/ui/Dialog";
import { BUTTON } from "../../../../components/ui/buttonStyles";
import { formatSavingsCurrency } from "../../../../utils/smartSave/savingsFormatters";
import { toDateInput } from "./goalForm";
import { ENTRY_COPY, newEntryValues, parseEntryForm } from "./ledgerForm";

const INPUT =
  "mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100 aria-[invalid=true]:border-red-400";

const EntryDialog = ({ type, goal, onClose, onSubmit }) => {
  const [values, setValues] = useState(newEntryValues);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [saving, setSaving] = useState(false);
  // One key per set of values: retrying the same entry cannot record it twice.
  const key = useRef(null);
  const id = useId();
  const copy = ENTRY_COPY[type];
  const money = (value) => formatSavingsCurrency(value, goal.currency);
  const limit = type === "withdrawal" ? goal.currentAmount : goal.remainingAmount;

  const change = (name, value) => {
    key.current = null;
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  };

  const submit = async (event) => {
    event.preventDefault();
    const result = parseEntryForm(values, { type, goal });
    setErrors(result.errors);
    if (!result.isValid) return;

    setSaving(true);
    setSubmitError("");
    key.current ??= crypto.randomUUID();

    try {
      await onSubmit(result.payload, key.current);
      onClose();
    } catch (failure) {
      setSubmitError(failure.message);
      setSaving(false);
    }
  };

  const field = (name, label, props) => (
    <div>
      <label htmlFor={`${id}-${name}`} className="text-sm font-semibold text-slate-800">{label}</label>
      <input
        id={`${id}-${name}`}
        value={values[name]}
        onChange={(event) => change(name, event.target.value)}
        aria-invalid={Boolean(errors[name])}
        aria-describedby={errors[name] ? `${id}-${name}-error` : undefined}
        className={INPUT}
        {...props}
      />
      {errors[name] && <p id={`${id}-${name}-error`} className="mt-1 text-xs text-red-600">{errors[name]}</p>}
    </div>
  );

  return (
    <Dialog title={copy.title} onClose={onClose} locked={saving}>
      <p className="mt-2 break-words text-sm leading-6 text-slate-600">
        <strong className="text-slate-900">{goal.name}</strong> holds {money(goal.currentAmount)} of {money(goal.targetAmount)}.
        This records money you moved yourself. SmartBudget does not move it.
      </p>

      <form onSubmit={submit} noValidate className="mt-5">
        <fieldset disabled={saving} className="space-y-4">
          {field("amount", `Amount (${goal.currency})`, { inputMode: "decimal", autoComplete: "off", placeholder: "0", autoFocus: true })}
          {limit > 0 && (
            <button type="button" onClick={() => change("amount", String(limit))} className={BUTTON.secondary}>
              {type === "withdrawal" ? "All of it" : "What is left"}: {money(limit)}
            </button>
          )}
          {field("date", copy.date, { type: "date", max: toDateInput(new Date()) })}
          {field("note", "Note (optional)", { maxLength: 500, autoComplete: "off" })}
        </fieldset>

        {submitError && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{submitError}</p>}

        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={saving} className={BUTTON.secondary}>Cancel</button>
          <button type="submit" disabled={saving} className={BUTTON.primary}>{saving ? "Saving..." : copy.submit}</button>
        </div>
      </form>
    </Dialog>
  );
};

export default EntryDialog;
