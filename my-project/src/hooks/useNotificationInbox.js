import { useCallback, useEffect, useRef, useState } from "react";

import { useNotifications } from "../context/useNotifications";
import {
  clearNotifications,
  deleteNotification,
  listNotifications,
  markAllAsRead,
  markAsRead,
} from "../services/notificationService";

// One page of notifications for `params` (a stable query string).
const useNotificationInbox = (params) => {
  const { unreadCount, pulse, refreshCount } = useNotifications();
  const [state, setState] = useState({ params: null, data: null, error: "" });
  const [refreshing, setRefreshing] = useState(false);
  const latest = useRef(0);

  const request = useCallback(() => {
    const id = ++latest.current;
    return listNotifications(new URLSearchParams(params))
      .then((data) => {
        // A slower, older request must not overwrite a newer answer.
        if (id === latest.current) setState({ params, data, error: "" });
      })
      .catch((error) => {
        if (id !== latest.current) return;
        setState((previous) => ({
          params,
          // Older records are only still right if they answer the same question.
          data: previous.params === params ? previous.data : null,
          error: error?.response?.data?.message || "Your notifications could not be loaded.",
        }));
      });
  }, [params]);

  useEffect(() => {
    request();
  }, [request, pulse]);

  const reload = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([request(), refreshCount()]);
    setRefreshing(false);
  }, [request, refreshCount]);

  const after = async (action) => {
    try {
      await action();
    } catch (error) {
      // Already gone, for instance deleted on another device: reload and carry on.
      if (error?.response?.status !== 404) throw error;
    }
    await reload();
  };

  return {
    section: { data: state.data ?? undefined, error: state.error },
    loading: refreshing || state.params !== params,
    unreadCount,
    reload,
    markRead: (id) => after(() => markAsRead(id)),
    markAllRead: () => after(markAllAsRead),
    remove: (id) => after(() => deleteNotification(id)),
    clearAll: () => after(clearNotifications),
  };
};

export default useNotificationInbox;
