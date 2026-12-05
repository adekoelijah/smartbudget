import { ArrowRight, Loader2 } from "lucide-react";
import { useRef, useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";

import AuthLayout from "../../components/auth/AuthLayout";
import { TEXT_LINK } from "../../components/auth/authStyles";
import FormMessage from "../../components/auth/FormMessage";
import GoogleButton from "../../components/auth/GoogleButton";
import OrDivider from "../../components/auth/OrDivider";
import PasswordField from "../../components/auth/PasswordField";
import { BUTTON } from "../../components/ui/buttonStyles";
import Field from "../../components/ui/Field";
import { INPUT } from "../../components/ui/inputStyles";
import { useAuth } from "../../hooks/useAuth";
import { useLogin } from "../../hooks/useLogin";
import { returnPath, validateLogin } from "./loginForm";

const Login = () => {
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const { pending, failure, notice, clearFailure, submit, resend } = useLogin();
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  // Covers both a visitor who is already signed in and a sign-in that has just succeeded.
  if (isAuthenticated) return <Navigate to={returnPath(location.state)} replace />;

  const change = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
    clearFailure();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const found = validateLogin(form);
    setErrors(found);

    if (found.email) return emailRef.current.focus();
    if (found.password) return passwordRef.current.focus();

    if (!(await submit(form))) {
      // A refused password is not left in the page.
      setForm((current) => ({ ...current, password: "" }));
      passwordRef.current?.focus();
    }
  };

  return (
    <AuthLayout
      title="Sign in"
      description="Enter your details to open your SmartBudget account."
      footer={
        <p className="mt-5 flex flex-wrap items-center justify-center gap-x-1.5 text-sm text-slate-600">
          New to SmartBudget?
          <Link to="/signup" className={TEXT_LINK}>Create a free account</Link>
        </p>
      }
    >
      {notice && <FormMessage tone={notice.tone}>{notice.text}</FormMessage>}
      {failure && (
        <FormMessage tone="error">
          <p>{failure.text}</p>
          {failure.unverified && (
            <>
              <button type="button" onClick={() => resend.send(failure.email)} disabled={resend.pending || resend.wait > 0} className={`${BUTTON.secondary} mt-2`}>
                {resend.pending ? "Sending…" : "Send a new verification email"}
              </button>
              {resend.message && <p className="mt-2 font-semibold">{resend.message}</p>}
            </>
          )}
        </FormMessage>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <Field label="Email address" error={errors.email}>
          {(attributes) => (
            <input
              {...attributes}
              ref={emailRef}
              name="email"
              type="email"
              inputMode="email"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={254}
              value={form.email}
              onChange={change}
              readOnly={pending}
              placeholder="name@example.com"
              className={`${INPUT} h-12`}
            />
          )}
        </Field>

        <div>
          <PasswordField label="Password" error={errors.password} inputRef={passwordRef} name="password" autoComplete="current-password" value={form.password} onChange={change} readOnly={pending} />
          <div className="flex justify-end text-sm">
            <Link to="/forgot-password" className={TEXT_LINK}>Forgot password?</Link>
          </div>
        </div>

        <button type="submit" disabled={pending} className={`${BUTTON.primary} h-12 w-full`}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
          {pending ? "Signing in…" : "Sign in"}
          {pending ? null : <ArrowRight className="h-4 w-4" aria-hidden="true" />}
        </button>
      </form>

      <OrDivider />
      <GoogleButton disabled={pending} />
    </AuthLayout>
  );
};

export default Login;
