import { ArrowRight, Loader2 } from "lucide-react";
import { useRef, useState } from "react";
import { Link, Navigate } from "react-router-dom";

import AuthLayout from "../../components/auth/AuthLayout";
import { TEXT_LINK } from "../../components/auth/authStyles";
import FormMessage from "../../components/auth/FormMessage";
import GoogleButton from "../../components/auth/GoogleButton";
import OrDivider from "../../components/auth/OrDivider";
import PasswordChecklist from "../../components/auth/PasswordChecklist";
import PasswordField from "../../components/auth/PasswordField";
import { BUTTON } from "../../components/ui/buttonStyles";
import Field from "../../components/ui/Field";
import { INPUT } from "../../components/ui/inputStyles";
import { useAuth } from "../../hooks/useAuth";
import { useSignup } from "../../hooks/useSignup";
import { isDraft } from "../legal/legalContent";
import { FIELDS, validateSignup } from "./signupForm";

const EMPTY = Object.freeze(Object.fromEntries(FIELDS.map((name) => [name, ""])));

const Signup = () => {
  const { isAuthenticated } = useAuth();
  const { pending, failure, clearFailure, submit } = useSignup();
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const form = useRef(null);

  if (isAuthenticated) return <Navigate to="/app" replace />;

  const change = (event) => {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
    clearFailure();
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const found = validateSignup(values);
    setErrors(found);

    const first = FIELDS.find((name) => found[name]);
    if (first) form.current.elements[first].focus();
    else submit(values);
  };

  const text = (name, label, props) => (
    <Field label={label} error={errors[name]}>
      {(attributes) => <input {...attributes} {...props} name={name} value={values[name]} onChange={change} readOnly={pending} className={`${INPUT} h-12`} />}
    </Field>
  );
  const password = (name, label) => (
    <PasswordField label={label} error={errors[name]} name={name} autoComplete="new-password" value={values[name]} onChange={change} readOnly={pending} />
  );

  return (
    <AuthLayout
      title="Create your account"
      description="Free, with no card or bank details. You confirm your email before the first sign-in."
      footer={
        <p className="mt-5 flex flex-wrap items-center justify-center gap-x-1.5 text-sm text-slate-600">
          Already have an account?
          <Link to="/login" className={TEXT_LINK}>Sign in</Link>
        </p>
      }
    >
      {failure && <FormMessage tone="error">{failure}</FormMessage>}

      <form ref={form} onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] gap-4">
          {text("firstName", "First name", { autoComplete: "given-name", maxLength: 40 })}
          {text("lastName", "Last name", { autoComplete: "family-name", maxLength: 40 })}
        </div>
        {text("email", "Email address", { type: "email", inputMode: "email", autoComplete: "email", autoCapitalize: "none", spellCheck: false, maxLength: 254, placeholder: "name@example.com" })}
        <div className="space-y-2">
          {password("password", "Password")}
          <PasswordChecklist value={values.password} />
        </div>
        {password("confirmPassword", "Confirm password")}

        <button type="submit" disabled={pending} className={`${BUTTON.primary} h-12 w-full`}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
          {pending ? "Creating your account…" : "Create account"}
          {pending ? null : <ArrowRight className="h-4 w-4" aria-hidden="true" />}
        </button>
      </form>

      {/* Agreement is not claimed for text that is still a draft. */}
      <p className="mt-3 text-center text-xs leading-5 text-slate-500">
        {isDraft() ? "Please read our " : "By creating an account you accept our "}
        <Link to="/terms" className="font-semibold text-blue-700 underline">Terms of use</Link> and{" "}
        <Link to="/privacy" className="font-semibold text-blue-700 underline">Privacy policy</Link>.
      </p>

      <OrDivider />
      <GoogleButton disabled={pending} />
    </AuthLayout>
  );
};

export default Signup;
