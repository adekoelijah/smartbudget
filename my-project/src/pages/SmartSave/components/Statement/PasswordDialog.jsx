import { Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import PasswordField from "../../../../components/auth/PasswordField";
import { BUTTON } from "../../../../components/ui/buttonStyles";
import Dialog from "../../../../components/ui/Dialog";

// Asks for the password of a protected PDF. It stays in this form only.
const PasswordDialog = ({ name, error, busy, onSubmit, onClose }) => {
  const [password, setPassword] = useState("");
  const [missing, setMissing] = useState(false);
  const input = useRef(null);

  // The dialog focuses its close button on opening; typing should start at once.
  useEffect(() => input.current.focus(), []);

  const submit = (event) => {
    event.preventDefault();
    if (!password) return setMissing(true);
    onSubmit(password);
    setPassword("");
  };

  return (
    <Dialog title="This PDF is protected" onClose={onClose} locked={busy}>
      <p className="mt-2 break-words text-sm leading-6 text-slate-600">
        Enter the password for <strong className="break-all text-slate-950">{name}</strong>. Your bank usually says what it is in the email that carried the statement. It is not your banking password or PIN.
      </p>
      <form onSubmit={submit} noValidate className="mt-4 space-y-4">
        <PasswordField
          label="PDF password"
          error={missing ? "Enter the password." : error}
          name="pdf-password"
          autoComplete="off"
          inputRef={input}
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            setMissing(false);
          }}
          readOnly={busy}
        />
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onClose} disabled={busy} className={BUTTON.secondary}>Cancel</button>
          <button type="submit" disabled={busy} className={BUTTON.primary}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {busy ? "Opening…" : "Open statement"}
          </button>
        </div>
      </form>
    </Dialog>
  );
};

export default PasswordDialog;
