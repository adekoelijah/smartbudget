import { useState } from "react";

import { FIELDS, TARGET_MONTH_OPTIONS, parseForm, toFormValues } from "./emergencyFundView";

const INPUT =
  "mt-1.5 min-h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-slate-900 outline-none transition focus:ring-4 disabled:bg-slate-50";

const inputState = (error) =>
  error ? "border-red-400 focus:ring-red-100" : "border-slate-300 focus:border-blue-500 focus:ring-blue-100";

const EmergencyFundForm = ({ plan, onSave }) => {
  const [values, setValues] = useState(() => toFormValues(plan));
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ saving: false, message: "", failed: false });

  const update = (name, value) => {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
    setStatus((current) => ({ ...current, message: "" }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const result = parseForm(values);
    setErrors(result.errors);
    if (!result.isValid) return;

    setStatus({ saving: true, message: "", failed: false });

    try {
      await onSave(result.plan);
      setStatus({ saving: false, message: "Saved.", failed: false });
    } catch (error) {
      setStatus({ saving: false, message: error.message, failed: true });
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-labelledby="plan-heading"
      className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <h2 id="plan-heading" className="text-lg font-bold text-slate-950">
        {plan ? "Update your plan" : "Create your plan"}
      </h2>

      <div className="mt-5 space-y-5">
        {FIELDS.map(({ name, label, hint, required }) => (
          <div key={name}>
            <label htmlFor={`ef-${name}`} className="text-sm font-semibold text-slate-800">
              {label}
            </label>
            <p id={`ef-${name}-hint`} className="text-xs leading-5 text-slate-500">
              {hint}
            </p>
            <input
              id={`ef-${name}`}
              inputMode="decimal"
              autoComplete="off"
              placeholder="₦0"
              required={required}
              disabled={status.saving}
              value={values[name]}
              onChange={(event) => update(name, event.target.value)}
              aria-invalid={Boolean(errors[name])}
              aria-describedby={`ef-${name}-hint${errors[name] ? ` ef-${name}-error` : ""}`}
              className={`${INPUT} ${inputState(errors[name])}`}
            />
            {errors[name] && (
              <p id={`ef-${name}-error`} role="alert" className="mt-1 text-xs text-red-600">
                {errors[name]}
              </p>
            )}
          </div>
        ))}

        <div>
          <label htmlFor="ef-targetMonths" className="text-sm font-semibold text-slate-800">
            Months of expenses to cover
          </label>
          <select
            id="ef-targetMonths"
            disabled={status.saving}
            value={values.targetMonths}
            onChange={(event) => update("targetMonths", Number(event.target.value))}
            className={`${INPUT} ${inputState()}`}
          >
            {/* A saved value outside the usual choices stays selectable. */}
            {[...new Set([...TARGET_MONTH_OPTIONS, values.targetMonths])]
              .sort((a, b) => a - b)
              .map((months) => (
                <option key={months} value={months}>
                  {months} months
                </option>
              ))}
          </select>
        </div>
      </div>

      <button
        type="submit"
        disabled={status.saving}
        className="mt-6 flex min-h-12 w-full items-center justify-center rounded-xl bg-blue-600 text-sm font-bold text-white transition hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-60"
      >
        {status.saving ? "Saving..." : plan ? "Save changes" : "Calculate and save"}
      </button>

      <p role="status" className={`mt-3 min-h-5 text-center text-sm ${status.failed ? "text-red-600" : "text-emerald-600"}`}>
        {status.message}
      </p>
    </form>
  );
};

export default EmergencyFundForm;
