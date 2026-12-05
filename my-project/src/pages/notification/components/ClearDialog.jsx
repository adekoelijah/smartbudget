import { useState } from "react";

import { BUTTON } from "../../../components/ui/buttonStyles";
import Dialog from "../../../components/ui/Dialog";

const ClearDialog = ({ unread, onClear, onClose }) => {
  const [clearing, setClearing] = useState(false);
  const [failure, setFailure] = useState("");

  const confirm = async () => {
    setClearing(true);
    setFailure("");
    try {
      await onClear();
      onClose();
    } catch (error) {
      setFailure(error?.response?.data?.message || "Your notifications could not be deleted. Please try again.");
      setClearing(false);
    }
  };

  return (
    <Dialog title="Delete all notifications?" onClose={onClose} locked={clearing}>
      <p className="mt-3 text-sm leading-6 text-slate-600">
        Every notification will be permanently removed
        {unread > 0 && <strong className="text-slate-900">, including {unread} you have not read</strong>}. Your transactions and
        budgets are not affected.
      </p>
      {failure && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">{failure}</p>}
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onClose} disabled={clearing} className={BUTTON.secondary}>Keep them</button>
        <button type="button" onClick={confirm} disabled={clearing} className={BUTTON.danger}>
          {clearing ? "Deleting…" : "Delete all"}
        </button>
      </div>
    </Dialog>
  );
};

export default ClearDialog;
