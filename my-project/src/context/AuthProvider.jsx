import { useCallback, useEffect, useMemo, useState } from "react";

import { loginUser, logoutUser } from "../services/authService";
import { markSessionEnded } from "../utils/sessionNotice";
import AuthContext from "./AuthContext";

const readToken = () => {
  try {
    return localStorage.getItem("token");
  } catch {
    return null;
  }
};

// The cached profile goes too, so the next person on a shared device cannot read it.
const forgetAccount = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
};

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(readToken);

  const completeLogin = useCallback((newToken) => {
    localStorage.setItem("token", newToken);
    setToken(newToken);
  }, []);

  // Resolves with what the sign-in page needs to explain a refusal.
  const login = useCallback(
    async (credentials) => {
      try {
        const reply = await loginUser(credentials);
        if (!reply?.token) return { success: false, status: 502 };

        completeLogin(reply.token);
        return { success: true };
      } catch (error) {
        const { status, data } = error.response ?? {};
        return { success: false, status, code: data?.code, message: data?.message, retryAfter: data?.retryAfter };
      }
    },
    [completeLogin]
  );

  // For when the server has already ended the session, as after a password reset.
  const forgetSession = useCallback(() => {
    forgetAccount();
    setToken(null);
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutUser();
    } catch (error) {
      console.error("LOGOUT_ERROR:", error.message);
    } finally {
      forgetAccount();
      setToken(null);
      window.location.href = "/login";
    }
  }, []);

  // Keeps other tabs in step.
  useEffect(() => {
    const sync = (event) => {
      if (event.key === "token") setToken(event.newValue);
    };

    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  // Raised by the API client when the session can no longer be refreshed.
  useEffect(() => {
    const endSession = () => {
      markSessionEnded();
      forgetAccount();
      setToken(null);
    };

    window.addEventListener("auth:logout", endSession);
    return () => window.removeEventListener("auth:logout", endSession);
  }, []);

  const value = useMemo(
    () => ({ token, isAuthenticated: Boolean(token), login, logout, completeLogin, forgetSession }),
    [token, login, logout, completeLogin, forgetSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
