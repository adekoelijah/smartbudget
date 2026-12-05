import { useState } from "react";

import { normaliseEmail } from "../pages/auth/loginForm";
import { describeResetFailure } from "../pages/auth/passwordForm";
import { forgotPassword, resetPassword } from "../services/authService";
import { useAuth } from "./useAuth";

// One request at a time: pending, then a reply or an explained failure.
const useRequest = () => {
  const [state, setState] = useState({ pending: false, reply: "", failure: null });

  const run = async (request) => {
    setState({ pending: true, reply: "", failure: null });

    try {
      const { message } = await request();
      setState({ pending: false, reply: message, failure: null });
      return true;
    } catch (error) {
      const { status, data } = error.response ?? {};
      setState({ pending: false, reply: "", failure: describeResetFailure({ status, code: data?.code, message: data?.message, retryAfter: data?.retryAfter }) });
      return false;
    }
  };

  return { ...state, run, clear: () => setState({ pending: false, reply: "", failure: null }) };
};

export const useForgotPassword = () => {
  const request = useRequest();

  return { ...request, submit: (email) => request.run(() => forgotPassword(normaliseEmail(email))) };
};

export const useResetPassword = (token) => {
  const request = useRequest();
  const { forgetSession } = useAuth();

  const submit = async (password) => {
    // The API has just ended every session, so this browser drops its own too.
    if (await request.run(() => resetPassword(token, password))) forgetSession();
  };

  return { ...request, submit };
};
