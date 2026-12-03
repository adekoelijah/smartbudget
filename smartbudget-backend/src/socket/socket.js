import { Server } from "socket.io";
import jwt from "jsonwebtoken";

import allowedOrigins from "../config/allowedOrigins.js";
import Session from "../models/Session.js";
import User from "../models/User.js";

let io;

// Same rules as the HTTP `protect` middleware.
const authenticate = async (socket, next) => {
  try {
    const decoded = jwt.verify(socket.handshake.auth?.token, process.env.JWT_SECRET);

    if (decoded.type !== "access" || !decoded.sessionId) {
      return next(new Error("Unauthorized"));
    }

    const [session, user] = await Promise.all([
      Session.exists({ _id: decoded.sessionId, user: decoded.id, isActive: true, isRevoked: false }),
      User.exists({ _id: decoded.id, isEmailVerified: true }),
    ]);

    if (!session || !user) {
      return next(new Error("Unauthorized"));
    }

    socket.data.userId = String(decoded.id);
    return next();
  } catch {
    return next(new Error("Unauthorized"));
  }
};

export const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: allowedOrigins,
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  io.use(authenticate);

  io.on("connection", (socket) => {
    // The room comes from the verified token, never from the client.
    socket.join(socket.data.userId);
  });

  return io;
};

export const getIO = () => {
  if (!io) throw new Error("Socket.IO not initialized");
  return io;
};

export const disconnectUserSockets = (userId) => {
  io?.in(String(userId)).disconnectSockets(true);
};
