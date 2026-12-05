import { Loader2, Mail } from "lucide-react";
import { useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";

import AuthLayout from "../../components/auth/AuthLayout";
import { TEXT_LINK } from "../../components/auth/authStyles";
import FormMessage from "../../components/auth/FormMessage";
import { BUTTON } from "../../components/ui/buttonStyles";
import Field from "../../components/ui/Field";
import { INPUT } from "../../components/ui/inputStyles";
import { useVerificationEmail } from "../../hooks/useVerificationEmail";
import { validateLogin } from "./loginForm";

// Shown after signup, and where a verification link that no longer works lands.
const VerifyEmail = () => {
  const { state } = useLocation();
  const [params] = useSearchParams();
  const expired = params.get("error") === "link";
  const [email, setEmail] = useState(state?.email ?? "");
  const [error, setError] = useState();
  const resend = useVerificationEmail();

  const submit = (event) => {
    event.preventDefault();
    const problem = validateLogin({ email, password: "-" }).email;
    setError(problem);
    if (!problem) resend.send(email.trim().toLowerCase());
  };

  return (
    <AuthLayout
      title={expired ? "That link no longer works" : "Check your email"}
      description={
        expired
          ? "Verification links work once and expire after 24 hours. Ask for a new one below."
          : "Open the verification link we sent, then sign in. It expires after 24 hours."
      }
      footer={
        <p className="mt-5 flex flex-wrap items-center justify-center gap-x-1.5 text-sm text-slate-600">
          Already verified?
          <Link to="/login" className={TEXT_LINK}>Sign in</Link>
        </p>
      }
    >
      {resend.message ? (
        <FormMessage tone={resend.failed ? "error" : "success"}>{resend.message}</FormMessage>
      ) : (
        state?.message && <FormMessage tone="info">{state.message}</FormMessage>
      )}

      <form onSubmit={submit} noValidate className="mt-6 space-y-4">
        <Field label="Email address" error={error} hint="Nothing arrived? Check spam, confirm the address and send it again.">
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
              onChange={(event) => {
                setEmail(event.target.value);
                setError(undefined);
                resend.reset();
              }}
              placeholder="name@example.com"
              className={`${INPUT} h-12`}
            />
          )}
        </Field>
        <button type="submit" disabled={resend.pending || resend.wait > 0} className={`${BUTTON.primary} h-12 w-full`}>
          {resend.pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Mail className="h-4 w-4" aria-hidden="true" />}
          {resend.wait > 0 ? `Send again in ${resend.wait}s` : "Send verification email"}
        </button>
      </form>
    </AuthLayout>
  );
};

export default VerifyEmail;
