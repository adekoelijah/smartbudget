import { useEffect, useState } from "react";

import { resendVerificationEmail } from "../services/authService";

// The API sends at most one a minute, so the button waits that long too.
const WAIT_SECONDS = 60;
const IDLE = Object.freeze({ pending: false, message: "", failed: false });

export const useVerificationEmail = () => {
  const [state, setState] = useState(IDLE);
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (!wait) return undefined;
    const timer = setTimeout(() => setWait((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const send = async (email) => {
    setState({ ...IDLE, pending: true });

    try {
      const reply = await resendVerificationEmail(email);
      setState({ ...IDLE, message: reply.message });
      setWait(WAIT_SECONDS);
    } catch (error) {
      setState({ ...IDLE, failed: true, message: error.response?.data?.message ?? "The email could not be sent. Try again." });
    }
  };

  return { ...state, wait, send, reset: () => setState(IDLE) };
};
