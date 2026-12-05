import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

import { arrivalNotice, describeFailure, normaliseEmail } from "../pages/auth/loginForm";
import { clearSessionEnded, wasSessionEnded } from "../utils/sessionNotice";
import { useAuth } from "./useAuth";
import { useVerificationEmail } from "./useVerificationEmail";

// Submission state for the sign-in page.
export const useLogin = () => {
  const { login } = useAuth();
  const [params] = useSearchParams();
  const [sessionEnded] = useState(wasSessionEnded);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState(null);
  const resend = useVerificationEmail();

  // Read once above, then forgotten, so a reload does not repeat it.
  useEffect(clearSessionEnded, []);

  const submit = async ({ email, password }) => {
    setPending(true);
    setFailure(null);
    resend.reset();

    const address = normaliseEmail(email);
    const result = await login({ email: address, password });

    if (!result.success) setFailure({ ...describeFailure(result), email: address });
    setPending(false);

    return result.success;
  };

  return {
    pending,
    failure,
    notice: failure ? null : arrivalNotice(params.get("error"), sessionEnded),
    clearFailure: () => setFailure(null),
    submit,
    resend,
  };
};
