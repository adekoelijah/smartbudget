import bcrypt from "bcryptjs";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import User from "../../models/User.js";
import Session from "../../models/Session.js";
import generateToken from "../../utils/generateToken.js";
import generateRefreshToken from "../../utils/generateRefreshToken.js";
import validatePassword from "../../utils/passwordValidator.js";
import { sendEmail } from "../../services/emailService.js";
// import { verificationEmailTemplate, } from "../../services/authEmailTemplates.js";
import { verificationEmailTemplate, passwordResetTemplate,} from "../../services/authEmailTemplates.js";
import { disconnectUserSockets } from "../../socket/socket.js";
import sendControllerError from "../../utils/sendControllerError.js";
import setRefreshCookie from "../../utils/setRefreshCookie.js";
import { alertAccountLocked, alertIfNewDevice, noticeSignupForExistingAccount } from "../../services/securityAlertService.js";
import isEnabled from "../../utils/isEnabled.js";


// Replace the old line with this
const client = new OAuth2Client(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_REDIRECT_URI
);




/* =========================================
   RESPONSE HELPERS (CONSISTENT API)
========================================= */


const hashToken = (token)=>{

return crypto
.createHash("sha256")
.update(token)
.digest("hex");

};

const createSession = async ({
  user,
  refreshToken,
  req,
}) => {

  const session =
    await Session.create({

      user:user._id,

      refreshTokenHash:
        hashToken(refreshToken),


      userAgent:
        req.headers["user-agent"] || "unknown",


      ipAddress:
        req.ip,


      device:
        req.headers["user-agent"] || "unknown",


      expiresAt:
        new Date(
          Date.now() +
          30 * 24 * 60 * 60 * 1000
        ),

      lastUsedAt:
        new Date(),

    });


  return session;

};


const revokedSession = (reason) => ({
  isActive: false,
  isRevoked: true,
  revokedAt: new Date(),
  revokedReason: reason,
});

const revokeAllSessions = async (userId, reason) => {
  await Session.updateMany({ user: userId, isRevoked: false }, revokedSession(reason));
  disconnectUserSockets(userId);
};

const sendSuccess = (
  res,
  status,
  message,
  data = {}
) => {
  return res.status(status).json({
    success: true,
    message,
    ...data,
  });
};

const sendError = (res, status, message, code) =>
  res.status(status).json({ success: false, ...(code ? { code } : {}), message });


/* =========================================
   SANITIZE USER new lines of code
========================================= */

const sanitizeUser = (user) => ({
  id: user._id,
  firstName: user.firstName,
  lastName: user.lastName,
  fullName: user.fullName,
  email: user.email,
  pendingEmail: user.pendingEmail || null,
  avatar: user.avatar || "",
  role: user.role,
  authProvider: user.authProvider,
  isEmailVerified: user.isEmailVerified,
});

/* =========================================
   GOOGLE AUTH REDIRECT
========================================= */
const OAUTH_STATE_COOKIE = "oauth_state";

const oauthStateOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/api/auth/google",
});

export const googleAuth = (req, res) => {
  // Ties the callback to the browser that started the sign-in.
  const state = crypto.randomBytes(16).toString("hex");
  res.cookie(OAUTH_STATE_COOKIE, state, { ...oauthStateOptions(), maxAge: 10 * 60 * 1000 });

  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID,
    redirect_uri: process.env.GOOGLE_REDIRECT_URI,
    state,
    response_type: "code",
    scope: "openid profile email",
    access_type: "offline",
    prompt: "consent",
  });


  const url =
    `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;


  

  return res.redirect(url);
};

// A code, not a message: the sign-in page decides the wording.
const backToLogin = (res, reason) => res.redirect(`${process.env.FRONTEND_URL}/login?error=${reason}`);

/* =========================================
   GOOGLE CALLBACK (CORE AUTH FLOW)
========================================= */
/* =========================================
   GOOGLE CALLBACK
========================================= */
export const googleCallback = async (req, res) => {

  
  try {

    const { code, state } = req.query;
    const expectedState = req.cookies?.[OAUTH_STATE_COOKIE];
    res.clearCookie(OAUTH_STATE_COOKIE, oauthStateOptions());

    if (!state || state !== expectedState) {
      return backToLogin(res, "google_expired");
    }


    // Also covers someone cancelling on Google's screen.
    if (!code) {
      return backToLogin(res, "google_failed");
    }


    

    const { tokens } = await client.getToken({
  code,
  redirect_uri: process.env.GOOGLE_REDIRECT_URI,
});


    

    if (!tokens.id_token) {
      throw new Error(
        "Google ID token missing"
      );
    }


    const ticket = await client.verifyIdToken({
      idToken: tokens.id_token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });


    const payload = ticket.getPayload();


    if (!payload?.email || payload.email_verified !== true) {
      return backToLogin(res, "google_unverified");
    }


    let user = await User.findOne({
      email: payload.email.toLowerCase(),
    });


    if (!user) {

  user = await User.create({

    firstName: payload.given_name || "Google",
    lastName: payload.family_name || "User",
    email: payload.email,
    avatar: payload.picture,
    authProvider: "google",
    isEmailVerified: true,
    lastLogin: new Date(),

  });

} else {

  // An unverified password account could have been registered by someone
  // else with this address, so its password is discarded. A verified one
  // keeps its password and simply gains Google sign-in.
  if (user.authProvider === "local" && !user.isEmailVerified) {
    user.authProvider = "google";
    user.password = undefined;
  }
  if (!isEnabled(user)) {
    return backToLogin(res, "account_disabled");
  }
  user.avatar = user.avatar || payload.picture;
  user.isEmailVerified = true;
  user.lastLogin = new Date();

  await user.save({
    validateBeforeSave:false,
  });

}


   await alertIfNewDevice(user, req.headers["user-agent"]);

   const refreshToken = generateRefreshToken(user._id);

const session = await createSession({
  user,
  refreshToken,
  req,
});

const token = generateToken(
  user._id,
  session._id
);



    setRefreshCookie(
      res,
      refreshToken
    );


    return res.redirect(
      // A fragment is never sent to servers or in Referer headers.
      `${process.env.FRONTEND_URL}/auth/success#token=${token}`
    );


  } catch (err) {


    console.error("🔥 GOOGLE CALLBACK ERROR");
   console.error("Message:", err.message);
   console.error("Stack:", err.stack);

if (err.response?.data) {
  console.error("Google Response:", err.response.data);
}


    return backToLogin(res, "google_failed");

  }

};

/* =========================================
   SIGNUP
========================================= */
const MAX_NAME_INPUT = 200;
const MAX_EMAIL = 254;
const MAX_PASSWORD = 128;

const isText = (value, max) => typeof value === "string" && value.length > 0 && value.length <= max;

// A new address and one that already has an account get the same replies, so accounts cannot be probed.
const SIGNUP_SENT = "Check your email to finish creating your account.";
const SIGNUP_UNSENT = "Your details were received, but the email could not be sent. Please request a new one.";

const answerSignup = (res, delivered) => sendSuccess(res, 201, delivered ? SIGNUP_SENT : SIGNUP_UNSENT);

const sendVerification = async (user, token) => {
  try {
    const { subject, html } = verificationEmailTemplate({
      firstName: user.firstName,
      verificationUrl: `${process.env.API_URL}/auth/verify-email/${token}`,
    });
    await sendEmail({ to: user.email, subject, html });
    return true;
  } catch (error) {
    console.error("SIGNUP_EMAIL_ERROR:", error.message);
    return false;
  }
};

export const signup = async (req, res) => {
  try {
    const { firstName, lastName, email, password } = req.body ?? {};

    if (![firstName, lastName].every((name) => isText(name, MAX_NAME_INPUT)) || !isText(email, MAX_EMAIL) || !isText(password, MAX_PASSWORD)) {
      return sendError(res, 400, "Enter your name, email and a password of up to 128 characters.", "VALIDATION_ERROR");
    }

    const passwordCheck = validatePassword(password);
    if (!passwordCheck.isValid) {
      return sendError(res, 400, passwordCheck.errors.join(", "), "VALIDATION_ERROR");
    }

    const user = new User({ firstName, lastName, email: email.trim().toLowerCase(), password, authProvider: "local" });
    // Checked before looking for the address, so bad details are refused either way.
    await user.validate();

    const existing = await User.findOne({ email: user.email });
    if (existing) {
      // The same work a new account costs, so the reply takes about as long.
      await bcrypt.hash(password, 10);
      return answerSignup(res, await noticeSignupForExistingAccount(existing));
    }

    const token = user.generateEmailVerificationToken();
    try {
      await user.save();
    } catch (error) {
      // Two requests for one address arrived together.
      if (error.code === 11000) return answerSignup(res, true);
      throw error;
    }

    return answerSignup(res, await sendVerification(user, token));
  } catch (error) {
    return sendControllerError(res, error, "Signup failed", "SIGNUP_ERROR:");
  }
};

/* =========================================
   LOGIN
========================================= */
// One reply for every failed sign-in, including a paused account, so accounts cannot be probed.
const INVALID_LOGIN =
  "Invalid email or password. After several failed attempts sign-in is paused for 15 minutes. If you signed up with Google, use Continue with Google.";
const DISABLED_ACCOUNT = "This account has been disabled. Contact support.";
// Compared against when there is no usable password, so every refusal takes about as long.
const DECOY_HASH = bcrypt.hashSync(crypto.randomUUID(), 10);

export const login = async (req, res) => {
  try {
    const { email, password } = req.body ?? {};

    if (!isText(email, MAX_EMAIL) || !isText(password, MAX_PASSWORD)) {
      return sendError(res, 400, "Enter your email and password.", "VALIDATION_ERROR");
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select("+password");

    if (!user?.password || user.isLocked()) {
      await bcrypt.compare(password, DECOY_HASH);
      return sendError(res, 401, INVALID_LOGIN, "INVALID_CREDENTIALS");
    }

    // Nothing about the account is revealed until the password is proven.
    if (!(await user.comparePassword(password))) {
      if (await user.incLoginAttempts()) await alertAccountLocked(user);
      return sendError(res, 401, INVALID_LOGIN, "INVALID_CREDENTIALS");
    }

    if (!isEnabled(user)) {
      return sendError(res, 403, DISABLED_ACCOUNT, "ACCOUNT_DISABLED");
    }

    if (!user.isEmailVerified) {
      return sendError(res, 403, "Please verify your email before signing in.", "EMAIL_NOT_VERIFIED");
    }

    await user.resetLoginAttempts();

    user.lastLogin = new Date();
    user.loginCount += 1;
    user.lastLoginIP = req.ip;
    user.lastLoginDevice = req.headers["user-agent"];
    await user.save({ validateBeforeSave: false });

    await alertIfNewDevice(user, req.headers["user-agent"]);

    const refreshToken = generateRefreshToken(user._id);
    const session = await createSession({ user, refreshToken, req });

    setRefreshCookie(res, refreshToken);

    return sendSuccess(res, 200, "Login successful", {
      token: generateToken(user._id, session._id),
      user: sanitizeUser(user),
    });
  } catch (err) {
    console.error("LOGIN_ERROR:", err);
    return sendError(res, 500, "Sign-in failed. Please try again.");
  }
};
/* =========================================
   CURRENT USER
========================================= */
export const getCurrentUser = async (req, res) => {
  try {

    if (!req.user) {
      return sendError(
        res,
        404,
        "User not found"
      );
    }


    return sendSuccess(
      res,
      200,
      "User fetched",
      {
        user: sanitizeUser(req.user),
      }
    );


  } catch (error) {

    console.error(
      "GET_CURRENT_USER_ERROR:",
      error
    );

    return sendError(
      res,
      500,
      "Failed to fetch user"
    );

  }
};

/* =========================================
   LOGOUT
========================================= */
export const logout = async(req,res)=>{

try {

const refreshToken =
req.cookies.refreshToken;

const targets = [{ _id: req.session._id }];

if (refreshToken) {
  targets.push({ refreshTokenHash: hashToken(refreshToken) });
}

await Session.updateMany(
  { user: req.user._id, $or: targets },
  revokedSession("User logout")
);

disconnectUserSockets(req.user._id);

res.clearCookie(
"refreshToken",
{
httpOnly:true,
secure:
process.env.NODE_ENV === "production",
sameSite:
process.env.NODE_ENV === "production"
?"none"
:"lax",
}
);


return sendSuccess(
res,
200,
"Logged out successfully"
);


}catch(error){

console.error(
"LOGOUT_ERROR:",
error
);


return sendError(
res,
500,
"Logout failed"
);

}

};
/* =========================================
   CHANGE PASSWORD
========================================= */
export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return sendError(res, 400, "Current password and new password are required");
    }
    const passwordCheck = validatePassword(newPassword);

if (!passwordCheck.isValid) {
  return sendError(
    res,
    400,
    passwordCheck.errors.join(", ")
  );
}

    const user = await User.findById(req.user.id).select("+password");

    if (!user) {
      return sendError(res, 404, "User not found");
    }

    const isMatch = await user.comparePassword(currentPassword);

    if (!isMatch) {
      return sendError(res, 400, "Current password is incorrect");
    }

    user.password = newPassword;
    await user.save();
    await revokeAllSessions(user._id, "Password changed");

    return sendSuccess(res, 200, "Password updated successfully");

  } catch (error) {
    console.error("CHANGE_PASSWORD_ERROR:", error);
    return sendError(res, 500, "Password update failed");
  }
};

/* =========================================
   VERIFY EMAIL
========================================= */
export const verifyEmail = async (req, res) => {
  try {
    const { token } = req.params;

    if (!token) {
      return sendError(res, 400, "Verification token is required.");
    }

    // Hash the incoming token so it matches the hashed token in MongoDB
    const hashedToken = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    const user = await User.findOne({
      emailVerificationToken: hashedToken,
      emailVerificationExpiry: { $gt: Date.now() },
    }).select("+emailVerificationToken +emailVerificationExpiry");

    if (!user) {
      if (req.accepts(["json", "html"]) === "html") {
        return res.redirect(`${process.env.FRONTEND_URL}/verify-email?error=link`);
      }
      return sendError(res, 400, "Verification link is invalid or has expired.", "INVALID_LINK");
    }
    // A pending address means this link confirms an email change.
    if (user.pendingEmail) {
      const taken = await User.exists({
        email: user.pendingEmail,
        _id: { $ne: user._id },
      });
      if (taken) {
        return sendError(res, 409, "Email address is already in use.");
      }
      user.email = user.pendingEmail;
      user.pendingEmail = undefined;
    } else if (user.isEmailVerified) {
      return sendSuccess(
        res,
        200,
        "Your email address has already been verified."
      );
    }

    // Verify account
    user.isEmailVerified = true;
    user.emailVerificationToken = undefined;
    user.emailVerificationExpiry = undefined;

    await user.save({
      validateBeforeSave: false,
    });

    // The link is opened from an email client: send browsers to the app.
    if (req.accepts(["json", "html"]) === "html") {
      return res.redirect(`${process.env.FRONTEND_URL}/email-verified`);
    }

    return sendSuccess(
      res,
      200,
      "Email verified successfully. You can now sign in.",
      {
        user: sanitizeUser(user),
      }
    );

  } catch (error) {
    console.error("VERIFY_EMAIL_ERROR:", error);

    return sendError(
      res,
      500,
      "Email verification failed."
    );
  }
};

/* =========================================
   RESEND VERIFICATION EMAIL
========================================= */
const RESEND_COOLDOWN_MS = 60 * 1000;
const RESEND_REPLY = "If that address is waiting to be verified, a verification email is on its way.";

export const resendVerificationEmail = async (req, res) => {
  try {
    const { email } = req.body ?? {};

    if (!isText(email, MAX_EMAIL)) {
      return sendError(res, 400, "Email address is required.", "VALIDATION_ERROR");
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    const recent = user?.lastVerificationEmailSent && Date.now() - user.lastVerificationEmailSent.getTime() < RESEND_COOLDOWN_MS;

    // Unknown, already verified and just sent all look the same from outside.
    if (!user || user.isEmailVerified || recent) {
      return sendSuccess(res, 200, RESEND_REPLY);
    }

    const token = user.generateEmailVerificationToken();
    await user.save({ validateBeforeSave: false });

    if (!(await sendVerification(user, token))) {
      return sendError(res, 500, "Failed to resend verification email.");
    }

    user.lastVerificationEmailSent = new Date();
    await user.save({ validateBeforeSave: false });

    return sendSuccess(res, 200, RESEND_REPLY);
  } catch (error) {
    console.error("RESEND_VERIFICATION_EMAIL_ERROR:", error);
    return sendError(res, 500, "Failed to resend verification email.");
  }
};

/* =========================================
   FORGOT PASSWORD
========================================= */
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;


    if (!email) {
      return sendError(
        res,
        400,
        "Email address is required."
      );
    }


    const normalizedEmail =
      email.trim().toLowerCase();


    const user = await User.findOne({
      email: normalizedEmail,
    });


    /*
      Security:
      Do not reveal whether an account exists.
    */
    if (!user) {
      return sendSuccess(
        res,
        200,
        "If an account exists, a password reset email has been sent."
      );
    }


    if (user.authProvider === "google") {
      return sendSuccess(
        res,
        200,
        "If an account exists, a password reset email has been sent."
      );
    }


    const resetToken =
      user.generatePasswordResetToken();


    await user.save({
      validateBeforeSave: false,
    });


    const resetUrl =
      `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;


    const emailTemplate =
      passwordResetTemplate({
        firstName: user.firstName,
        resetUrl,
      });


    await sendEmail({
      to: user.email,
      subject: emailTemplate.subject,
      html: emailTemplate.html,
    });


    return sendSuccess(
      res,
      200,
      "Password reset email sent successfully."
    );


  } catch(error){

  console.error("FORGOT_PASSWORD_ERROR:", error);

  return sendError(
    res,
    500,
    "Unable to send the password reset email. Please try again later."
  );
  }
};

/* =========================================
   RESET PASSWORD
========================================= */
export const resetPassword = async (req, res) => {
  try {

    const { token } = req.params;

    const { password } = req.body;


    if (!token || !password) {
      return sendError(
        res,
        400,
        "Token and new password are required."
      );
    }


    const passwordCheck =
      validatePassword(password);


    if (!passwordCheck.isValid) {
      return sendError(
        res,
        400,
        passwordCheck.errors.join(", ")
      );
    }


    const hashedToken =
      crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");


    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpiry: {
        $gt: Date.now(),
      },
    })
    .select(
      "+passwordResetToken +passwordResetExpiry"
    );


    if (!user) {
      return sendError(
        res,
        400,
        "Reset token is invalid or expired."
      );
    }


    user.password = password;

    user.passwordResetToken = undefined;

    user.passwordResetExpiry = undefined;

    user.passwordChangedAt = new Date();
    // The reset link reached this address, which is what verification proves.
    user.isEmailVerified = true;
    user.loginAttempts = 0;
    user.lockUntil = undefined;

    await user.save();
    await revokeAllSessions(user._id, "Password reset");


    return sendSuccess(
      res,
      200,
      "Password reset successful. Please login again."
    );


  } catch(error) {

    console.error(
      "RESET_PASSWORD_ERROR:",
      error
    );


    return sendError(
      res,
      500,
      "Password reset failed."
    );

  }
};

/* =========================================
   REFRESH ACCESS TOKEN
========================================= */
export const refreshAccessToken = async(req,res)=>{

try {


const refreshToken =
req.cookies.refreshToken;


if(!refreshToken){

return sendError(
res,
401,
"Refresh token required."
);

}


const decoded =
jwt.verify(
refreshToken,
process.env.JWT_REFRESH_SECRET
);



const session =
await Session.findOne({

user: decoded.id,

refreshTokenHash:
hashToken(refreshToken),
isActive:true,
isRevoked:false,

});



if(!session){

return sendError(
res,
401,
"Invalid session."
);

}



if(
session.expiresAt < Date.now()
){

session.isActive = false;
session.isRevoked = true;

await session.save();


return sendError(
res,
401,
"Session expired."
);

}



const user =
await User.findById(decoded.id);



if(!user || !isEnabled(user)){

return sendError(
res,
401,
"Sign in again to continue."
);

}



session.lastUsedAt =
new Date();


await session.save();



// const accessToken =
// generateToken(user._id);
const accessToken =
generateToken(
  user._id,
  session._id
);





return sendSuccess(
res,
200,
"Token refreshed successfully.",
{
token:accessToken,
}
);



}catch(error){

console.error(
"REFRESH_TOKEN_ERROR:",
error
);


return sendError(
res,
401,
"Invalid refresh token."
);

}

};

