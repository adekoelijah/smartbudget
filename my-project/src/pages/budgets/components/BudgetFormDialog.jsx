import { Loader2 } from "lucide-react";
import { useId, useState } from "react";

import { BUTTON } from "../../../components/ui/buttonStyles";
import Dialog from "../../../components/ui/Dialog";
import Field from "../../../components/ui/Field";
import { INPUT } from "../../../components/ui/inputStyles";
import { naira } from "../../../utils/naira";
import { TEXT_LIMIT, initialBudgetForm, toBudgetPayload, validateBudget } from "../budgetForm";
import { categoryHistory } from "../budgetView";

const spendingHint = (transactions, category, today) => {
  if (!category.trim()) return "Expenses saved with this category count towards the budget.";
  if (!transactions) return "";

  const { thisMonth, lastMonth } = categoryHistory(transactions, category, today);
  return `Spent in this category: ${naira(thisMonth)} this month, ${naira(lastMonth)} last month.`;
};

// Mount to open. `budget` is set when editing.
const BudgetFormDialog = ({ budget, category, budgets, suggestions, transactions, today, onSave, onClose }) => {
  const listId = useId();
  const [form, setForm] = useState(() => initialBudgetForm(budget, category));
  const [errors, setErrors] = useState({});
  const [failure, setFailure] = useState("");
  const [saving, setSaving] = useState(false);

  const set = (key) => (event) => setForm((previous) => ({ ...previous, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    const found = validateBudget(form, budgets, budget);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    setFailure("");
    try {
      await onSave(budget?._id, toBudgetPayload(form));
      onClose();
    } catch (error) {
      setFailure(error?.response?.data?.message || "We could not confirm the save. Refresh the page before trying again.");
      setSaving(false);
    }
  };

  return (
    <Dialog title={budget ? "Edit budget" : "Create a budget"} onClose={onClose} locked={saving}>
      <form onSubmit={submit} noValidate className="mt-5 space-y-4">
        <Field label="Category" error={errors.category} hint={spendingHint(transactions, form.category, today)}>
          {(props) => <input {...props} list={listId} value={form.category} onChange={set("category")} autoComplete="off" placeholder="Choose or type, e.g. Food" className={`${INPUT} h-11`} />}
        </Field>
        <datalist id={listId}>
          {suggestions.map((name) => <option key={name} value={name} />)}
        </datalist>

        <Field label="Monthly limit (₦)" error={errors.limit}>
          {(props) => <input {...props} inputMode="decimal" autoComplete="off" value={form.limit} onChange={set("limit")} placeholder="0.00" className={`${INPUT} h-12 text-lg font-bold tabular-nums`} />}
        </Field>

        <Field label="Name (optional)" error={errors.name} hint="Left blank, the budget is named after its category.">
          {(props) => <input {...props} maxLength={TEXT_LIMIT} value={form.name} onChange={set("name")} className={`${INPUT} h-11`} />}
        </Field>

        {failure && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{failure}</p>}

        <p className="text-xs leading-5 text-slate-500">
          The limit applies to each calendar month. It does not block spending or change any transaction.
        </p>

        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onClose} disabled={saving} className={BUTTON.secondary}>Cancel</button>
          <button type="submit" disabled={saving} className={BUTTON.primary}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {saving ? "Saving…" : budget ? "Save changes" : "Create budget"}
          </button>
        </div>
      </form>
    </Dialog>
  );
};

export default BudgetFormDialog;
