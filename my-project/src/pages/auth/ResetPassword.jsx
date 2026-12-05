import { ArrowRight, Loader2 } from "lucide-react";
import { useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";

import AuthLayout from "../../components/auth/AuthLayout";
import { TEXT_LINK } from "../../components/auth/authStyles";
import FormMessage from "../../components/auth/FormMessage";
import PasswordChecklist from "../../components/auth/PasswordChecklist";
import PasswordField from "../../components/auth/PasswordField";
import { BUTTON } from "../../components/ui/buttonStyles";
import { useResetPassword } from "../../hooks/usePasswordReset";
import { validateNewPassword } from "./passwordForm";

const EMPTY = Object.freeze({ password: "", confirmPassword: "" });

const ResetPassword = () => {
  const { token } = useParams();
  const { pending, reply, failure, submit, clear } = useResetPassword(token);
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const form = useRef(null);

  const change = (event) => {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
    clear();
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const found = validateNewPassword(values);
    setErrors(found);

    const first = Object.keys(found)[0];
    if (first) form.current.elements[first].focus();
    else submit(values.password);
  };

  const field = (name, label) => (
    <PasswordField label={label} error={errors[name]} name={name} autoComplete="new-password" value={values[name]} onChange={change} readOnly={pending} />
  );

  if (reply) {
    return (
      <AuthLayout title="Password changed" description="Every device that was signed in has been signed out.">
        <FormMessage tone="success">{reply}</FormMessage>
        <Link to="/login" className={`${BUTTON.primary} mt-6 h-12 w-full`}>
          Go to sign in
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </AuthLayout>
    );
  }

  if (failure?.deadLink) {
    return (
      <AuthLayout title="That link no longer works" description="Reset links work once and expire after 30 minutes.">
        <FormMessage tone="error">{failure.text}</FormMessage>
        <Link to="/forgot-password" className={`${BUTTON.primary} mt-6 h-12 w-full`}>Ask for a new link</Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Choose a new password"
      description="Saving it signs you out on every device."
      footer={
        <p className="mt-5 flex justify-center text-sm">
          <Link to="/login" className={TEXT_LINK}>Back to sign in</Link>
        </p>
      }
    >
      {failure && <FormMessage tone="error">{failure.text}</FormMessage>}

      <form ref={form} onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <div className="space-y-2">
          {field("password", "New password")}
          <PasswordChecklist value={values.password} />
        </div>
        {field("confirmPassword", "Confirm new password")}
        <button type="submit" disabled={pending} className={`${BUTTON.primary} h-12 w-full`}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
          {pending ? "Saving…" : "Save new password"}
        </button>
      </form>
    </AuthLayout>
  );
};

export default ResetPassword;
