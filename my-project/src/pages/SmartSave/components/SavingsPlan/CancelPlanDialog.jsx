import { useState } from "react";

import Dialog from "../../../../components/ui/Dialog";
import { BUTTON } from "../../../../components/ui/buttonStyles";

const CancelPlanDialog = ({ plan, onClose, onConfirm }) => {
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState("");

  const confirm = async () => {
    setCancelling(true);
    setError("");

    try {
      await onConfirm();
      onClose();
    } catch (failure) {
      setError(failure.message);
      setCancelling(false);
    }
  };

  return (
    <Dialog title="Cancel this plan?" onClose={onClose} locked={cancelling}>
      <p className="mt-3 break-words text-sm leading-6 text-slate-600">
        <strong className="text-slate-900">{plan.name}</strong> will move to Ended and cannot be restarted. Your goal and
        the money recorded on it are not changed.
      </p>
      {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" onClick={onClose} disabled={cancelling} className={BUTTON.secondary}>Keep plan</button>
        <button type="button" onClick={confirm} disabled={cancelling} className={BUTTON.danger}>
          {cancelling ? "Cancelling..." : "Cancel plan"}
        </button>
      </div>
    </Dialog>
  );
};

export default CancelPlanDialog;
