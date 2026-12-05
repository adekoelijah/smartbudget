// The signed-in devices of the current user.
import mongoose from "mongoose";

import Session from "../../models/Session.js";
import { disconnectUserSockets } from "../../socket/socket.js";
import describeDevice from "../../utils/describeDevice.js";
import sendControllerError from "../../utils/sendControllerError.js";

const liveSessions = (userId) => ({ user: userId, isActive: true, isRevoked: false, expiresAt: { $gt: new Date() } });

const revoked = (reason) => ({ isActive: false, isRevoked: true, revokedAt: new Date(), revokedReason: reason });

export const listSessions = async (req, res) => {
  try {
    const current = String(req.session._id);
    const sessions = await Session.find(liveSessions(req.user._id)).sort({ lastActiveAt: -1 }).lean();
    const data = sessions.map((session) => ({
      id: String(session._id),
      device: describeDevice(session.device),
      ipAddress: session.ipAddress,
      signedInAt: session.createdAt,
      lastActiveAt: session.lastActiveAt,
      isCurrent: String(session._id) === current,
    }));

    // This device first.
    data.sort((a, b) => Number(b.isCurrent) - Number(a.isCurrent));

    return res.status(200).json({ success: true, data });
  } catch (error) {
    return sendControllerError(res, error, "Unable to load your devices.", "LIST_SESSIONS_ERROR:");
  }
};

export const revokeSession = async (req, res) => {
  try {
    const { sessionId } = req.params;

    if (sessionId === String(req.session._id)) {
      return res.status(400).json({ success: false, message: "Use Sign out to end the session on this device." });
    }

    const result = mongoose.isValidObjectId(sessionId)
      ? await Session.updateOne({ ...liveSessions(req.user._id), _id: sessionId }, revoked("Signed out from settings"))
      : { matchedCount: 0 };

    if (!result.matchedCount) {
      return res.status(404).json({ success: false, message: "That device is no longer signed in." });
    }

    // Open sockets reconnect only if their own session is still valid.
    disconnectUserSockets(req.user._id);

    return res.status(200).json({ success: true, message: "Device signed out." });
  } catch (error) {
    return sendControllerError(res, error, "Unable to sign out that device.", "REVOKE_SESSION_ERROR:");
  }
};

export const revokeOtherSessions = async (req, res) => {
  try {
    const { modifiedCount } = await Session.updateMany(
      { user: req.user._id, isRevoked: false, _id: { $ne: req.session._id } },
      revoked("Signed out other devices")
    );

    disconnectUserSockets(req.user._id);

    return res.status(200).json({ success: true, message: "Other devices signed out.", data: { count: modifiedCount } });
  } catch (error) {
    return sendControllerError(res, error, "Unable to sign out other devices.", "REVOKE_OTHER_SESSIONS_ERROR:");
  }
};
