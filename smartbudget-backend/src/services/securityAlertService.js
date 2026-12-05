// Tells an account owner about sign-in events they may not have caused.
import Notification from "../models/Notification.js";
import Session from "../models/Session.js";
import describeDevice from "../utils/describeDevice.js";
import { securityAlertTemplate } from "./authEmailTemplates.js";
import { sendEmail } from "./emailService.js";

// An alert that cannot be delivered must never decide whether someone can sign in.
const alert = async (user, title, message) => {
  try {
    await Notification.create({ user: user._id, type: "security", priority: "high", title, message });
    const { subject, html } = securityAlertTemplate({
      firstName: user.firstName,
      title,
      message,
      resetUrl: `${process.env.FRONTEND_URL}/forgot-password`,
    });
    await sendEmail({ to: user.email, subject, html });
    return true;
  } catch (error) {
    console.error("SECURITY_ALERT_ERROR:", error.message);
    return false;
  }
};

const NOTICE_COOLDOWN_MS = 10 * 60 * 1000;

// Someone filled in the signup form with an address that is already registered.
// Resolves to false only when the email could not be sent.
export const noticeSignupForExistingAccount = async (user) => {
  // Claimed in one step, so repeated or parallel requests cannot flood the owner.
  const claimed = await user.constructor.updateOne(
    { _id: user._id, $or: [{ lastSignupNoticeAt: null }, { lastSignupNoticeAt: { $lt: new Date(Date.now() - NOTICE_COOLDOWN_MS) } }] },
    { lastSignupNoticeAt: new Date() }
  );
  if (!claimed.modifiedCount) return true;

  return alert(
    user,
    "You already have an account",
    "Someone tried to create an account with your email address. Sign in, use Continue with Google, or reset your password. Your account has not changed."
  );
};

export const alertAccountLocked = (user) =>
  alert(
    user,
    "Sign-in paused",
    "Several wrong passwords were entered for your account, so sign-in is paused for 15 minutes. If this was not you, reset your password."
  );

export const alertPasswordChanged = async (user) => {
  if (user.notificationSettings?.security?.passwordChanges === false) return;

  await alert(
    user,
    "Password changed",
    "The password on your account was changed and every device was signed out. If this was not you, reset your password now."
  );
};

// Call before the new session is stored. The first device on an account is not news.
export const alertIfNewDevice = async (user, userAgent = "") => {
  try {
    if (user.notificationSettings?.security?.newLogin === false) return;

    const known = (await Session.distinct("device", { user: user._id })).map(describeDevice);
    const device = describeDevice(userAgent);
    if (!known.length || known.includes(device)) return;

    await alert(
      user,
      "New device signed in",
      `Your account was signed in from ${device}. If this was not you, change your password and sign that device out.`
    );
  } catch (error) {
    console.error("SECURITY_ALERT_ERROR:", error.message);
  }
};
