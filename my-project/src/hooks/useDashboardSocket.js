import { useEffect, useRef } from "react";
import { io } from "socket.io-client";

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL ||
  import.meta.env.VITE_API_URL?.replace(/\/api\/?$/, "") ||
  "http://localhost:5000";

let socket = null;
let owner = null;

const getSocket = () => {
  socket ??= io(SOCKET_URL, {
    autoConnect: false,
    // Read on every (re)connect so a refreshed token is used.
    auth: (callback) => callback({ token: localStorage.getItem("token") }),
    withCredentials: true,
    transports: ["websocket", "polling"],
    reconnectionAttempts: 5,
  });
  return socket;
};

// Calls `onChange` when the account's records may have changed on the server.
const useDashboardSocket = (userId, onChange) => {
  const handler = useRef(onChange);

  useEffect(() => {
    handler.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!userId) return undefined;

    const connection = getSocket();
    // The server picks the account at connection time, so a new account needs a new connection.
    if (owner && owner !== userId) connection.disconnect();
    owner = userId;
    const changed = () => handler.current();

    connection.on("dashboard:event", changed);
    // Events sent while disconnected are lost, so reload after reconnecting.
    connection.io.on("reconnect", changed);
    if (!connection.connected) connection.connect();

    return () => {
      connection.off("dashboard:event", changed);
      connection.io.off("reconnect", changed);
    };
  }, [userId]);
};

export default useDashboardSocket;
