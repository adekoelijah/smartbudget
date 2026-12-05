import { useCallback, useEffect, useMemo, useState } from "react";

import useDashboardSocket from "../hooks/useDashboardSocket";
import { useAuth } from "../hooks/useAuth";
import { useUser } from "../hooks/useUser";
import { getUnreadCount } from "../services/notificationService";
import NotificationContext from "./notificationContextObject";

const POLL_MS = 60_000;

// Holds the unread count for the whole app and says when it is time to look again.
export const NotificationProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const { user } = useUser();
  const owner = isAuthenticated ? user?._id ?? user?.id : undefined;
  const [count, setCount] = useState({ owner: undefined, value: 0 });
  // Goes up whenever the server may have something new.
  const [pulse, setPulse] = useState(0);

  const beat = useCallback(() => setPulse((value) => value + 1), []);

  const refreshCount = useCallback(() => {
    if (!owner) return Promise.resolve();
    return getUnreadCount()
      .then((value) => setCount({ owner, value }))
      // A badge is not worth an error message; the last known number stays.
      .catch((error) => console.error("Unread count could not be loaded:", error.message));
  }, [owner]);

  useEffect(() => {
    refreshCount();
  }, [refreshCount, pulse]);

  useEffect(() => {
    if (!owner) return undefined;
    const check = () => {
      if (document.visibilityState === "visible") beat();
    };
    const timer = setInterval(check, POLL_MS);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [owner, beat]);

  useDashboardSocket(owner, beat);

  // The count is tagged with its account, so one user never sees another's number.
  const unreadCount = owner && count.owner === owner ? count.value : 0;
  const value = useMemo(() => ({ unreadCount, pulse, refreshCount }), [unreadCount, pulse, refreshCount]);

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
};
