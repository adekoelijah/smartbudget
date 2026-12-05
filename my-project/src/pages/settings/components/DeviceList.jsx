import { Monitor } from "lucide-react";
import { useState } from "react";

import Dialog from "../../../components/ui/Dialog";
import { BUTTON } from "../../../components/ui/buttonStyles";
import useLoaded from "../../../hooks/useLoaded";
import { listSessions, revokeOtherSessions, revokeSession } from "../../../services/sessionService";
import { formatWhen } from "../settingsForms";
import { Card, Message } from "./FormParts";

const DeviceList = () => {
  const { data, loading, error, reload } = useLoaded(listSessions, "Unable to load your devices.");
  const [busy, setBusy] = useState(null);
  const [actionError, setActionError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const others = data?.filter((session) => !session.isCurrent) ?? [];

  const run = async (id, action) => {
    setBusy(id);
    setActionError("");
    try {
      await action();
    } catch (failure) {
      setActionError(failure?.response?.data?.message || "That did not work. Try again.");
    } finally {
      // Reload either way, because a failure often means our list is old.
      await reload();
      setBusy(null);
      setConfirming(false);
    }
  };

  return (
    <Card title="Where you are signed in" description="Sign out anything you do not recognise, then change your password.">
      {!data && loading && <p role="status" className="text-sm text-slate-500">Loading your devices...</p>}
      <Message error={error} onRetry={reload} />
      <Message error={actionError} />

      {data && (
        <ul className="divide-y divide-slate-100">
          {data.map((session) => (
            <li key={session.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4 first:pt-0">
              <div className="flex min-w-0 flex-1 basis-48 items-center gap-4">
                <Monitor className="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="break-words text-sm font-bold text-slate-950">
                    {session.device}
                    {session.isCurrent && <span className="ml-2 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">This device</span>}
                  </p>
                  <p className="mt-0.5 break-words text-xs leading-5 text-slate-500">
                    Last active {formatWhen(session.lastActiveAt)}
                    {session.ipAddress && ` · IP ${session.ipAddress}`}
                  </p>
                </div>
              </div>
              {!session.isCurrent && (
                <button type="button" disabled={busy !== null} onClick={() => run(session.id, () => revokeSession(session.id))} className={BUTTON.secondary}>
                  {busy === session.id ? "Signing out..." : "Sign out"}
                  <span className="sr-only"> {session.device}, last active {formatWhen(session.lastActiveAt)}</span>
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {others.length > 0 && (
        <div className="mt-3 flex justify-end">
          <button type="button" disabled={busy !== null} onClick={() => setConfirming(true)} className={BUTTON.danger}>Sign out all other devices</button>
        </div>
      )}

      {confirming && (
        <Dialog title="Sign out other devices?" onClose={() => setConfirming(false)} locked={busy !== null}>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {others.length === 1 ? "1 other device" : `${others.length} other devices`} will need to sign in again. You stay signed in here.
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" onClick={() => setConfirming(false)} disabled={busy !== null} className={BUTTON.secondary}>Keep them</button>
            <button type="button" onClick={() => run("others", revokeOtherSessions)} disabled={busy !== null} className={BUTTON.danger}>Sign them out</button>
          </div>
        </Dialog>
      )}
    </Card>
  );
};

export default DeviceList;
