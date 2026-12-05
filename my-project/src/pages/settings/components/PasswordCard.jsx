import { Check, Circle } from "lucide-react";
import { useState } from "react";

import { BUTTON } from "../../../components/ui/buttonStyles";
import { useAuth } from "../../../hooks/useAuth";
import { changePassword } from "../../../services/authService";
import { PASSWORD_RULES, parsePasswordForm } from "../settingsForms";
import { Card, Field, Message } from "./FormParts";

const EMPTY = Object.freeze({ currentPassword: "", newPassword: "", confirmPassword: "" });
const SIGN_OUT_DELAY_MS = 2500;

const PasswordCard = () => {
  const { logout } = useAuth();
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState({ success: "", error: "" });
  const done = Boolean(result.success);

  const field = (name, label, autoComplete) => (
    <Field
      label={label}
      type="password"
      name={name}
      autoComplete={autoComplete}
      value={values[name]}
      error={errors[name]}
      onChange={(event) => {
        setValues((current) => ({ ...current, [name]: event.target.value }));
        setErrors((current) => ({ ...current, [name]: undefined }));
      }}
    />
  );

  const submit = async (event) => {
    event.preventDefault();
    const parsed = parsePasswordForm(values);
    setErrors(parsed.errors);
    setResult({ success: "", error: "" });
    if (!parsed.isValid) return;

    setSaving(true);
    try {
      await changePassword(values);
      setValues(EMPTY);
      // The API ends every session when the password changes.
      setResult({ success: "Password changed. Signing you out so you can sign in with it.", error: "" });
      setTimeout(logout, SIGN_OUT_DELAY_MS);
    } catch (failure) {
      setResult({ success: "", error: failure?.response?.data?.message || "Unable to change your password." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card title="Password" description="Changing it signs you out on every device, including this one.">
      <form onSubmit={submit} noValidate>
        <fieldset disabled={saving || done} className="space-y-4">
          {field("currentPassword", "Current password", "current-password")}
          {field("newPassword", "New password", "new-password")}
          <ul aria-label="Password requirements" className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))] gap-1.5">
            {PASSWORD_RULES.map((rule) => {
              const met = rule.test(values.newPassword);
              const Icon = met ? Check : Circle;

              return (
                <li key={rule.label} className={`flex items-center gap-2 text-xs ${met ? "text-emerald-700" : "text-slate-500"}`}>
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {rule.label}
                  <span className="sr-only">{met ? " (met)" : " (not yet met)"}</span>
                </li>
              );
            })}
          </ul>
          {field("confirmPassword", "Confirm new password", "new-password")}
        </fieldset>
        <div className="mt-5 flex justify-end">
          <button type="submit" disabled={saving || done} className={BUTTON.primary}>{saving ? "Changing..." : "Change password"}</button>
        </div>
      </form>
      <Message {...result} />
    </Card>
  );
};

export default PasswordCard;
