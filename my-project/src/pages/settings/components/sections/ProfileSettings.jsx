import { useState } from "react";

import { BUTTON } from "../../../../components/ui/buttonStyles";
import { useUser } from "../../../../context/useUser";
import { changesEmail, initials, parseProfileForm, toProfileValues } from "../../settingsForms";
import { Card, Field, Message } from "../FormParts";

const ProfileForm = ({ user, saving, onSave }) => {
  const [values, setValues] = useState(() => toProfileValues(user));
  const [errors, setErrors] = useState({});
  const isGoogle = user.authProvider === "google";
  const emailChanged = changesEmail(values, user);
  const { isDirty } = parseProfileForm(values, user);

  const field = (name, label, props) => (
    <Field
      label={label}
      name={name}
      value={values[name]}
      error={errors[name]}
      onChange={(event) => {
        setValues((current) => ({ ...current, [name]: event.target.value }));
        setErrors((current) => ({ ...current, [name]: undefined }));
      }}
      {...props}
    />
  );

  const submit = async (event) => {
    event.preventDefault();
    const result = parseProfileForm(values, user);
    setErrors(result.errors);
    if (result.isValid && result.isDirty && (await onSave(result.payload))) {
      setValues((current) => ({ ...current, currentPassword: "" }));
    }
  };

  const reset = () => {
    setValues(toProfileValues(user));
    setErrors({});
  };

  return (
    <form onSubmit={submit} noValidate>
      <fieldset disabled={saving} className="space-y-4">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))] gap-4">
          {field("firstName", "First name", { autoComplete: "given-name", maxLength: 50 })}
          {field("lastName", "Last name", { autoComplete: "family-name", maxLength: 50 })}
        </div>
        {field("email", "Email address", {
          type: "email",
          autoComplete: "email",
          disabled: isGoogle,
          hint: isGoogle ? "You sign in with Google, so this address cannot be changed here." : "We send a link to a new address before it replaces this one.",
        })}
        {emailChanged && field("currentPassword", "Current password", { type: "password", autoComplete: "current-password" })}
      </fieldset>
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <button type="button" onClick={reset} disabled={saving || !isDirty} className={BUTTON.secondary}>Discard</button>
        <button type="submit" disabled={saving || !isDirty} className={BUTTON.primary}>{saving ? "Saving..." : "Save changes"}</button>
      </div>
    </form>
  );
};

const ProfileSettings = () => {
  const { user, loading, error, updatingProfile, updateProfile, refreshUser } = useUser();
  const [result, setResult] = useState({ success: "", error: "" });

  if (!user) {
    return loading ? (
      <p role="status" className="text-sm text-slate-500">Loading your profile...</p>
    ) : (
      <Message error={error || "Your profile could not be loaded."} onRetry={() => refreshUser({ force: true })} />
    );
  }

  const save = async (payload) => {
    setResult({ success: "", error: "" });
    const response = await updateProfile(payload);
    setResult(response.success ? { success: response.message || "Profile updated.", error: "" } : { success: "", error: response.message });
    return response.success;
  };

  return (
    <div className="space-y-6">
      <div className="flex min-w-0 items-center gap-4 rounded-3xl bg-slate-950 p-6">
        <span aria-hidden="true" className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white/10 text-lg font-bold text-white">{initials(user)}</span>
        <div className="min-w-0">
          <p className="break-words text-xl font-bold text-white">{[user.firstName, user.lastName].filter(Boolean).join(" ")}</p>
          <p className="break-all text-sm text-slate-400">{user.email}</p>
          <p className="mt-1 text-xs text-slate-400">
            {user.authProvider === "google" ? "Signs in with Google" : "Signs in with email and password"}
          </p>
        </div>
      </div>

      <Card title="Your details">
        {user.pendingEmail && (
          <p role="status" className="mb-4 break-words rounded-2xl bg-amber-50 p-3.5 text-sm leading-6 text-amber-900">
            Waiting for you to confirm {user.pendingEmail}. Until then you keep using {user.email}.
          </p>
        )}
        <ProfileForm user={user} saving={updatingProfile} onSave={save} />
        <Message {...result} />
      </Card>
    </div>
  );
};

export default ProfileSettings;
