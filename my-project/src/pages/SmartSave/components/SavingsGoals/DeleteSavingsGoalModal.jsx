import { useState } from "react";

import Dialog from "../../../../components/ui/Dialog";
import { BUTTON } from "../../../../components/ui/buttonStyles";
import { formatSavingsCurrency } from "../../../../utils/smartSave/savingsFormatters";

const DeleteSavingsGoalModal = ({ goal, onClose, onConfirm }) => {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const confirm = async () => {
    setDeleting(true);
    setError("");

    try {
      await onConfirm();
      onClose();
    } catch (failure) {
      setError(failure.message);
      setDeleting(false);
    }
  };

  return (
    <Dialog title="Delete this goal?" onClose={onClose} locked={deleting}>
      <p className="mt-3 break-words text-sm leading-6 text-slate-600">
        <strong className="text-slate-900">{goal.name}</strong> will be removed from your goals.
        {goal.currentAmount > 0 &&
          ` It shows ${formatSavingsCurrency(goal.currentAmount, goal.currency)} saved. Deleting it does not move any money.`}
      </p>

      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="mt-6 flex justify-end gap-2">
        <button type="button" onClick={onClose} disabled={deleting} className={BUTTON.secondary}>
          Keep goal
        </button>
        <button type="button" onClick={confirm} disabled={deleting} className={BUTTON.danger}>
          {deleting ? "Deleting..." : "Delete goal"}
        </button>
      </div>
    </Dialog>
  );
};

export default DeleteSavingsGoalModal;
