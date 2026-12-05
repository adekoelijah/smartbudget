import { Loader2 } from "lucide-react";
import { useState } from "react";

import { BUTTON } from "../../../components/ui/buttonStyles";
import Dialog from "../../../components/ui/Dialog";
import Field from "../../../components/ui/Field";
import { INPUT } from "../../../components/ui/inputStyles";
import { localDateString } from "../../../utils/dates";
import {
  NOTE_LIMIT,
  TITLE_LIMIT,
  categoryChoices,
  changeType,
  editForm,
  initialForm,
  toPayload,
  validateTransaction,
} from "../transactionForm";

// Mount to open. Pass `transaction` to edit one; otherwise a new `type` is added.
const TransactionDialog = ({ type, transaction, onSave, onClose }) => {
  const [form, setForm] = useState(() => (transaction ? editForm(transaction) : initialForm(type, localDateString())));
  const [errors, setErrors] = useState({});
  const [failure, setFailure] = useState("");
  const [saving, setSaving] = useState(false);

  const set = (key) => (event) => setForm((previous) => ({ ...previous, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    const found = validateTransaction(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    setFailure("");
    try {
      await onSave(toPayload(form, transaction));
      onClose();
    } catch (error) {
      // Without a reply the save may still have happened, so do not invite a blind retry.
      setFailure(
        error?.response?.data?.message || "We could not confirm the save. Check your transactions before trying again."
      );
      setSaving(false);
    }
  };

  const saveLabel = transaction ? "Save changes" : form.type === "income" ? "Save income" : "Save expense";

  return (
    <Dialog title={transaction ? "Edit transaction" : "Add a transaction"} onClose={onClose} locked={saving}>
      <form onSubmit={submit} noValidate className="mt-5 space-y-4">
        <fieldset>
          <legend className="text-sm font-semibold text-slate-700">Type</legend>
          <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
            {["expense", "income"].map((value) => (
              <label key={value} className="cursor-pointer">
                <input
                  type="radio"
                  name="type"
                  value={value}
                  checked={form.type === value}
                  onChange={() => setForm((previous) => changeType(previous, value))}
                  className="peer sr-only"
                />
                <span className="flex min-h-10 items-center justify-center rounded-lg text-sm font-semibold capitalize text-slate-600 peer-checked:bg-white peer-checked:text-slate-950 peer-checked:shadow-sm peer-focus-visible:outline-2 peer-focus-visible:outline-blue-600">
                  {value}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <Field label="Amount (₦)" error={errors.amount}>
          {(props) => <input {...props} inputMode="decimal" autoComplete="off" value={form.amount} onChange={set("amount")} placeholder="0.00" className={`${INPUT} h-12 text-lg font-bold tabular-nums`} />}
        </Field>

        <Field label="Title" error={errors.title}>
          {(props) => <input {...props} maxLength={TITLE_LIMIT} value={form.title} onChange={set("title")} placeholder={form.type === "income" ? "e.g. March salary" : "e.g. Groceries"} className={`${INPUT} h-11`} />}
        </Field>

        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))] gap-4">
          <Field label="Category" error={errors.category}>
            {(props) => (
              <select {...props} value={form.category} onChange={set("category")} className={`${INPUT} h-11`}>
                <option value="">Choose a category</option>
                {categoryChoices(form.type, form.category).map((category) => <option key={category}>{category}</option>)}
              </select>
            )}
          </Field>
          <Field label="Date" error={errors.date}>
            {(props) => <input {...props} type="date" value={form.date} onChange={set("date")} className={`${INPUT} h-11`} />}
          </Field>
        </div>

        <Field label="Note (optional)" error={errors.note}>
          {(props) => <textarea {...props} rows={2} maxLength={NOTE_LIMIT} value={form.note} onChange={set("note")} className={`${INPUT} py-2.5`} />}
        </Field>

        {failure && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{failure}</p>}

        <p className="text-xs text-slate-500">This only changes your records. No money is moved.</p>

        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onClose} disabled={saving} className={BUTTON.secondary}>Cancel</button>
          <button type="submit" disabled={saving} className={BUTTON.primary}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {saving ? "Saving…" : saveLabel}
          </button>
        </div>
      </form>
    </Dialog>
  );
};

export default TransactionDialog;
