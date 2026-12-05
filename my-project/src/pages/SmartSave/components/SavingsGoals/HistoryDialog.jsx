import { useState } from "react";
import { Link } from "react-router-dom";

import Dialog from "../../../../components/ui/Dialog";
import { BUTTON } from "../../../../components/ui/buttonStyles";
import useGoalHistory from "../../../../hooks/useGoalHistory";
import { formatSavingsCurrency } from "../../../../utils/smartSave/savingsFormatters";
import { dayLabel, describeActivity } from "../SavingsActivity/activityView";

const PAGE = 20;
const MAX = 100;

const Entry = ({ entry, goal, busy, confirming, onAsk, onCancel, onConfirm }) => {
  const meta = describeActivity({ ...entry, goal });
  const kind = entry.type === "withdrawal" ? "Withdrawal" : "Added";
  const amount = formatSavingsCurrency(entry.amount, entry.currency);
  const when = dayLabel(entry.occurredAt);

  return (
    <li className="py-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="min-w-0 flex-1 basis-40">
          <p className="text-sm font-semibold text-slate-900">
            {kind}
            {entry.status === "reversed" && <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">Undone</span>}
          </p>
          <p className="break-words text-xs leading-5 text-slate-500">{when}{entry.note && ` · ${entry.note}`}</p>
        </div>
        <p className={`text-sm font-bold tabular-nums ${meta.isVoid ? "text-slate-400 line-through" : meta.isSaved ? "text-emerald-700" : "text-slate-800"}`}>
          {meta.sign}{amount}
        </p>
        {entry.status === "completed" && !confirming && (
          <button type="button" disabled={busy} onClick={onAsk} aria-label={`Undo ${kind.toLowerCase()} of ${amount}, ${when}`} className={BUTTON.secondary}>
            Undo
          </button>
        )}
      </div>
      {confirming && (
        <div className="mt-2 flex flex-wrap items-center justify-end gap-2 rounded-xl bg-amber-50 p-3">
          <p className="min-w-0 flex-1 basis-40 text-xs leading-5 text-amber-900">Undo this if it was recorded by mistake. It stays in the history.</p>
          <button type="button" disabled={busy} onClick={onCancel} className={BUTTON.secondary}>Keep</button>
          <button type="button" disabled={busy} onClick={onConfirm} className={BUTTON.danger}>{busy ? "Undoing..." : "Undo entry"}</button>
        </div>
      )}
    </li>
  );
};

const HistoryDialog = ({ goal, onClose, onUndo }) => {
  const [limit, setLimit] = useState(PAGE);
  const { data, loading, error, reload } = useGoalHistory(goal.id, limit);
  const [confirming, setConfirming] = useState(null);
  const [busy, setBusy] = useState(false);
  const [undoError, setUndoError] = useState("");
  const total = data?.meta.pagination.total ?? 0;

  const undo = async (entryId) => {
    setBusy(true);
    setUndoError("");
    try {
      await onUndo(entryId);
    } catch (failure) {
      setUndoError(failure.message);
    } finally {
      await reload();
      setConfirming(null);
      setBusy(false);
    }
  };

  return (
    <Dialog title={`History of ${goal.name}`} onClose={onClose} locked={busy}>
      <p className="mt-2 text-sm text-slate-600">Holds {formatSavingsCurrency(goal.currentAmount, goal.currency)} now.</p>

      {undoError && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{undoError}</p>}
      {error && (
        <div role="alert" className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-red-50 p-3">
          <p className="min-w-0 flex-1 text-sm text-red-700">{data ? `This may be out of date. ${error}` : error}</p>
          <button type="button" onClick={reload} className={BUTTON.secondary}>Try again</button>
        </div>
      )}
      {!data && loading && <p role="status" className="mt-4 text-sm text-slate-500">Loading history...</p>}
      {data && total === 0 && <p className="mt-4 rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">Nothing has been recorded yet.</p>}

      {total > 0 && (
        <ul className="mt-3 divide-y divide-slate-100">
          {data.data.map((entry) => (
            <Entry
              key={entry.id}
              entry={entry}
              goal={goal}
              busy={busy}
              confirming={confirming === entry.id}
              onAsk={() => setConfirming(entry.id)}
              onCancel={() => setConfirming(null)}
              onConfirm={() => undo(entry.id)}
            />
          ))}
        </ul>
      )}

      {data && total > data.data.length && (
        <div className="mt-3 text-center">
          {limit < MAX ? (
            <button type="button" disabled={loading} onClick={() => setLimit((value) => value + PAGE)} className={BUTTON.secondary}>Show older</button>
          ) : (
            <Link to="/app/smart-save/activity" className={BUTTON.secondary}>See older entries in Activity</Link>
          )}
        </div>
      )}
    </Dialog>
  );
};

export default HistoryDialog;
