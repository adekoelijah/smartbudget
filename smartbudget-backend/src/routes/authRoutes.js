import { listSessions, revokeOtherSessions, revokeSession } from "../config/controllers/sessionController.js";


// import express from "express";
// import {
//   googleAuth,
//   googleCallback,
//   signup,
//   login,
//   logout,
//   getCurrentUser,
//   changePassword,
 
// } from "../config/controllers/authController.js";


import express from "express";
import {
  googleAuth,
  googleCallback,
  signup,
  login,
  logout,
  getCurrentUser,
  changePassword,

  verifyEmail,
  resendVerificationEmail,
  forgotPassword,
  resetPassword,
  refreshAccessToken,

} from "../config/controllers/authController.js";




import protect from "../middleware/authMiddleware.js";
import rateLimit from "../middleware/rateLimitMiddleware.js";
import asyncHandler from "../utils/asyncHandler.js";

const router = express.Router();

// Tokens and account details must not be kept by browsers or proxies.
router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

/* PUBLIC */
router.get("/google", googleAuth);
// router.get("/google/callback", googleCallback);

router.get("/google/callback", googleCallback);

router.post("/signup", rateLimit("signup"), asyncHandler(signup));
router.post("/login", rateLimit("login"), asyncHandler(login));
router.post(
    "/refresh-token",
    rateLimit("refreshToken"),
    asyncHandler(refreshAccessToken)
);

router.get(
    "/verify-email/:token",
    asyncHandler(verifyEmail)
);

router.post(
    "/resend-verification",
    rateLimit("verification"),
    asyncHandler(resendVerificationEmail)
);

router.post(
    "/forgot-password",
    rateLimit("forgotPassword"),
    asyncHandler(forgotPassword)
);

router.post(
    "/reset-password/:token",
    rateLimit("resetPassword"),
    asyncHandler(resetPassword)
);
// router.post("/logout", logout);
router.post(
    "/logout",
    protect,
    asyncHandler(logout)
);




/* PROTECTED */
router.get("/me", protect, asyncHandler(getCurrentUser));
router.put("/change-password", protect, rateLimit("changePassword"), asyncHandler(changePassword));

/* SIGNED-IN DEVICES */
router.get("/sessions", protect, asyncHandler(listSessions));
router.post("/sessions/revoke-others", protect, asyncHandler(revokeOtherSessions));
router.delete("/sessions/:sessionId", protect, asyncHandler(revokeSession));

export default router;

