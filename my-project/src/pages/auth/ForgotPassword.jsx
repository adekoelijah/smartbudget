import { ArrowLeft, Loader2, Mail } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import AuthLayout from "../../components/auth/AuthLayout";
import { TEXT_LINK } from "../../components/auth/authStyles";
import FormMessage from "../../components/auth/FormMessage";
import { BUTTON } from "../../components/ui/buttonStyles";
import Field from "../../components/ui/Field";
import { INPUT } from "../../components/ui/inputStyles";
import { useForgotPassword } from "../../hooks/usePasswordReset";
import { validateLogin } from "./loginForm";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [error, setError] = useState();
  const { pending, reply, failure, submit, clear } = useForgotPassword();

  const handleSubmit = (event) => {
    event.preventDefault();
    const problem = validateLogin({ email, password: "-" }).email;
    setError(problem);
    if (!problem) submit(email);
  };

  return (
    <AuthLayout
      title="Reset your password"
      description="Enter the email address on your account and we will send a link to choose a new password."
      footer={
        <p className="mt-5 flex justify-center text-sm">
          <Link to="/login" className={`${TEXT_LINK} gap-1.5`}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to sign in
          </Link>
        </p>
      }
    >
      {reply && (
        <FormMessage tone="success">
          <p>{reply}</p>
          <p className="mt-1">The link works once and expires after 30 minutes. Check your spam folder too.</p>
        </FormMessage>
      )}
      {failure && <FormMessage tone="error">{failure.text}</FormMessage>}

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <Field label="Email address" error={error} hint="If you sign in with Google, you have no SmartBudget password. Use Continue with Google instead.">
          {(attributes) => (
            <input
              {...attributes}
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={254}
              value={email}
              readOnly={pending}
              onChange={(event) => {
                setEmail(event.target.value);
                setError(undefined);
                clear();
              }}
              placeholder="name@example.com"
              className={`${INPUT} h-12`}
            />
          )}
        </Field>
        <button type="submit" disabled={pending || Boolean(reply)} className={`${BUTTON.primary} h-12 w-full`}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Mail className="h-4 w-4" aria-hidden="true" />}
          {pending ? "Sending…" : reply ? "Email requested" : "Send reset link"}
        </button>
      </form>
    </AuthLayout>
  );
};

export default ForgotPassword;
