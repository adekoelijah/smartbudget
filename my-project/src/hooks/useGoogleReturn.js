import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { ARRIVAL_PROBLEMS, arrivalState, describeCompletionFailure } from "../pages/auth/authSuccessView";
import { getUserFor } from "../services/authService";
import { clearGoogleStart, readGoogleStart } from "../utils/googleSignIn";
import { useAuth } from "./useAuth";

// Finishes a Google sign-in. The token is checked before it replaces anything,
// so a failure leaves the current session as it was.
const useGoogleReturn = () => {
  const { isAuthenticated, completeLogin } = useAuth();
  const navigate = useNavigate();
  // Read once, before the address is cleaned below.
  const [arrival] = useState(() => {
    const token = new URLSearchParams(window.location.hash.slice(1)).get("token");
    const start = readGoogleStart();
    return { token, start, state: arrivalState({ token, started: Boolean(start), signedIn: isAuthenticated }) };
  });
  const [tries, setTries] = useState(0);
  const [failure, setFailure] = useState(() => ARRIVAL_PROBLEMS[arrival.state] ?? null);

  // The token must not stay in the address bar or the history.
  useEffect(() => {
    window.history.replaceState(window.history.state, "", window.location.pathname);
  }, []);

  useEffect(() => {
    if (arrival.state !== "verify") return undefined;
    let current = true;

    getUserFor(arrival.token)
      .then(() => {
        if (!current) return;
        clearGoogleStart();
        completeLogin(arrival.token);
        navigate(arrival.start.returnTo, { replace: true });
      })
      .catch((error) => current && setFailure(describeCompletionFailure(error.response)));

    return () => {
      current = false;
    };
  }, [arrival, tries, completeLogin, navigate]);

  const retry = () => {
    setFailure(null);
    setTries((count) => count + 1);
  };

  return { already: arrival.state === "already", signedIn: isAuthenticated, failure, retry };
};

export default useGoogleReturn;
