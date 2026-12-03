import { useCallback, useState } from "react";

import { useAuth } from "../../../../hooks/useAuth";
import { changePassword } from "../../../../services/authService";
import SecuritySettings from "./SecuritySettings";

const EMPTY_FORM = { currentPassword: "", newPassword: "", confirmPassword: "" };
const SIGN_OUT_DELAY_MS = 2000;

// Supplies the data and actions SecuritySettings expects from its parent.
const SecuritySettingsContainer = () => {
  const { logout } = useAuth();
  const [passwordForm, setPasswordForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const updatePasswordField = useCallback((field, value) => {
    setPasswordForm((previous) => ({ ...previous, [field]: value }));
  }, []);

  // Errors propagate: SecuritySettings displays them.
  const handleChangePassword = useCallback(async () => {
    setSaving(true);
    setMessage("");
    try {
      await changePassword(passwordForm);
      setPasswordForm(EMPTY_FORM);
      // The server ends every session after a password change.
      setMessage("Password updated. Please sign in again.");
      setTimeout(logout, SIGN_OUT_DELAY_MS);
    } finally {
      setSaving(false);
    }
  }, [passwordForm, logout]);

  return (
    <SecuritySettings
      passwordForm={passwordForm}
      updatePasswordField={updatePasswordField}
      onChangePassword={handleChangePassword}
      loading={{ password: saving }}
      message={message}
    />
  );
};

export default SecuritySettingsContainer;
