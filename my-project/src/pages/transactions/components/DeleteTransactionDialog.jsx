import { useState } from "react";

import { BUTTON } from "../../../components/ui/buttonStyles";
import Dialog from "../../../components/ui/Dialog";
import { naira } from "../../../utils/naira";
import { formatDay } from "../../dashboard/dashboardView";

const DeleteTransactionDialog = ({ transaction, onDelete, onClose }) => {
  const [deleting, setDeleting] = useState(false);
  const [failure, setFailure] = useState("");

  const confirm = async () => {
    setDeleting(true);
    setFailure("");
    try {
      await onDelete(transaction.id);
      onClose();
    } catch (error) {
      setFailure(error?.response?.data?.message || "The transaction could not be deleted. Please try again.");
      setDeleting(false);
    }
  };

  return (
    <Dialog title="Delete this transaction?" onClose={onClose} locked={deleting}>
      <p className="mt-3 break-words text-sm leading-6 text-slate-600">
        <strong className="text-slate-900">{transaction.title}</strong>, {transaction.type} of{" "}
        <strong className="text-slate-900">{naira(transaction.amount)}</strong> on {formatDay(transaction.day)}. It will be
        removed from your totals and budgets. This cannot be undone.
      </p>
      {failure && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">{failure}</p>}
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onClose} disabled={deleting} className={BUTTON.secondary}>Keep it</button>
        <button type="button" onClick={confirm} disabled={deleting} className={BUTTON.danger}>
          {deleting ? "Deleting…" : "Delete transaction"}
        </button>
      </div>
    </Dialog>
  );
};

export default DeleteTransactionDialog;
