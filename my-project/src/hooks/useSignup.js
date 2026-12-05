import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { describeSignupFailure, toAccount } from "../pages/auth/signupForm";
import { signupUser } from "../services/authService";

export const useSignup = () => {
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState("");

  const submit = async (values) => {
    const account = toAccount(values);
    setPending(true);
    setFailure("");

    try {
      const reply = await signupUser(account);
      navigate("/verify-email", { state: { email: account.email, message: reply.message } });
    } catch (error) {
      const { status, data } = error.response ?? {};
      setFailure(describeSignupFailure({ status, message: data?.message, retryAfter: data?.retryAfter }));
      setPending(false);
    }
  };

  return { pending, failure, clearFailure: () => setFailure(""), submit };
};
