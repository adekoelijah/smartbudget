import { Loader2, RefreshCw } from "lucide-react";
import { Link, Navigate } from "react-router-dom";

import AuthLayout from "../../components/auth/AuthLayout";
import { TEXT_LINK } from "../../components/auth/authStyles";
import FormMessage from "../../components/auth/FormMessage";
import GoogleButton from "../../components/auth/GoogleButton";
import { BUTTON } from "../../components/ui/buttonStyles";
import useGoogleReturn from "../../hooks/useGoogleReturn";

// Where Google sign-in lands. Most visits pass through in a moment.
const AuthSuccess = () => {
  const { already, signedIn, failure, retry } = useGoogleReturn();

  if (already) return <Navigate to="/app" replace />;

  return (
    <AuthLayout
      title={failure ? "Google sign-in did not finish" : "Signing you in"}
      description={failure ? "Nothing was changed on this device." : "We are confirming your Google sign-in."}
      footer={
        failure && (
          <p className="mt-5 flex justify-center text-sm">
            <Link to={signedIn ? "/app" : "/login"} className={TEXT_LINK}>{signedIn ? "Go to your account" : "Sign in with email instead"}</Link>
          </p>
        )
      }
    >
      {failure ? (
        <>
          <FormMessage tone="error">{failure.text}</FormMessage>
          <div className="mt-6">
            {failure.retry ? (
              <button type="button" onClick={retry} className={`${BUTTON.primary} h-12 w-full`}>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Try again
              </button>
            ) : (
              <GoogleButton />
            )}
          </div>
        </>
      ) : (
        <div role="status" className="mt-6 flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <Loader2 className="h-5 w-5 shrink-0 animate-spin text-blue-600" aria-hidden="true" />
          <p className="text-sm font-semibold text-slate-700">Checking your account…</p>
        </div>
      )}
    </AuthLayout>
  );
};

export default AuthSuccess;
