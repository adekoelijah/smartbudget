import { useState } from "react";

import { BUTTON } from "../../../components/ui/buttonStyles";
import Dialog from "../../../components/ui/Dialog";

const DeleteBudgetDialog = ({ budget, onDelete, onClose }) => {
  const [deleting, setDeleting] = useState(false);
  const [failure, setFailure] = useState("");

  const confirm = async () => {
    setDeleting(true);
    setFailure("");
    try {
      await onDelete(budget._id);
      onClose();
    } catch (error) {
      setFailure(error?.response?.data?.message || "The budget could not be deleted. Please try again.");
      setDeleting(false);
    }
  };

  return (
    <Dialog title="Delete this budget?" onClose={onClose} locked={deleting}>
      <p className="mt-3 break-words text-sm leading-6 text-slate-600">
        <strong className="text-slate-900">{budget.name}</strong> and its limit will be removed. Your transactions are kept.
      </p>
      {failure && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">{failure}</p>}
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onClose} disabled={deleting} className={BUTTON.secondary}>Keep budget</button>
        <button type="button" onClick={confirm} disabled={deleting} className={BUTTON.danger}>
          {deleting ? "Deleting…" : "Delete budget"}
        </button>
      </div>
    </Dialog>
  );
};

export default DeleteBudgetDialog;
