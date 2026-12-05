import { useId, useState } from "react";

import { BUTTON } from "../../../../components/ui/buttonStyles";
import useLoaded from "../../../../hooks/useLoaded";
import { getNotificationSettings, getPreferences, saveTimezone, saveTransactionAlerts } from "../../../../services/preferencesService";
import { timeZones } from "../../settingsForms";
import { Card, INPUT, Message } from "../FormParts";

const failureText = (failure) => failure?.response?.data?.message || "Your change was not saved. Try again.";

const TimezoneForm = ({ saved, onSaved }) => {
  const id = useId();
  const [value, setValue] = useState(saved);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState({ success: "", error: "" });

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setResult({ success: "", error: "" });
    try {
      onSaved(await saveTimezone(value));
      setResult({ success: "Time zone saved.", error: "" });
    } catch (failure) {
      setResult({ success: "", error: failureText(failure) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit}>
      <label htmlFor={id} className="text-sm font-semibold text-slate-800">Time zone</label>
      <select id={id} value={value} disabled={saving} onChange={(event) => setValue(event.target.value)} className={INPUT}>
        {timeZones(saved).map((zone) => <option key={zone} value={zone}>{zone.replaceAll("_", " ")}</option>)}
      </select>
      <div className="mt-4 flex justify-end">
        <button type="submit" disabled={saving || value === saved} className={BUTTON.primary}>{saving ? "Saving..." : "Save time zone"}</button>
      </div>
      <Message {...result} />
    </form>
  );
};

const AlertsSwitch = ({ enabled, onSaved }) => {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const change = async (event) => {
    setSaving(true);
    setError("");
    try {
      onSaved(await saveTransactionAlerts(event.target.checked));
    } catch (failure) {
      setError(failureText(failure));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <label className="flex min-h-11 items-start gap-3">
        <input type="checkbox" checked={enabled} disabled={saving} onChange={change} className="mt-1 h-5 w-5 shrink-0 accent-blue-600" />
        <span>
          <span className="block text-sm font-semibold text-slate-900">Transaction notifications</span>
          <span className="block text-sm leading-6 text-slate-500">Add a notification in the app each time you record income or an expense.</span>
        </span>
      </label>
      <p role="status" className="sr-only">{saving ? "Saving" : ""}</p>
      <Message error={error} />
    </>
  );
};

const Loading = () => <p role="status" className="text-sm text-slate-500">Loading...</p>;

const PreferenceSettings = () => {
  const preferences = useLoaded(getPreferences, "Unable to load your preferences.");
  const notifications = useLoaded(getNotificationSettings, "Unable to load your notification settings.");

  return (
    <div className="space-y-6">
      <Card title="Region" description="Decides when a month starts and ends for your budgets and savings. Amounts are shown in naira (₦).">
        {preferences.loading && !preferences.data && <Loading />}
        <Message error={preferences.error} onRetry={preferences.reload} />
        {preferences.data && <TimezoneForm saved={preferences.data.regional.timezone} onSaved={preferences.setData} />}
      </Card>

      <Card title="Notifications">
        {notifications.loading && !notifications.data && <Loading />}
        <Message error={notifications.error} onRetry={notifications.reload} />
        {notifications.data && <AlertsSwitch enabled={notifications.data.financial.transactionAlerts} onSaved={notifications.setData} />}
      </Card>
    </div>
  );
};

export default PreferenceSettings;
