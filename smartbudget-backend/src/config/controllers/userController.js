
import User from "../../models/User.js";
import { sendEmail } from "../../services/emailService.js";
import { verificationEmailTemplate } from "../../services/authEmailTemplates.js";

/* =========================================
   SANITIZE USER
========================================= */

const sanitizeUser = (user) => ({
  id: user._id,
  firstName: user.firstName,
  lastName: user.lastName,
  fullName:
    user.fullName ||
    `${user.firstName || ""} ${user.lastName || ""}`.trim(),
  email: user.email,
  pendingEmail: user.pendingEmail || null,
  avatar: user.avatar || "",
  role: user.role,
  status: user.status,
  authProvider: user.authProvider,
  isEmailVerified: user.isEmailVerified,
  preferences: user.preferences,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

/* =========================================
   GET CURRENT USER
   GET /api/users/profile
========================================= */

export const getCurrentUser = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "User profile fetched successfully.",
      user: sanitizeUser(user),
    });
  } catch (error) {
    console.error("GET_CURRENT_USER_ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch user profile.",
    });
  }
};

/* =========================================
   UPDATE CURRENT USER
   PUT /api/users/profile
========================================= */

export const updateCurrentUser = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const user = await User.findById(userId).select("+password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const {
      firstName,
      lastName,
      email,
      avatar,
      currentPassword,
    } = req.body;

    let emailChangeToken = null;

    /* -----------------------------------------
       VALIDATE FIRST NAME
    ----------------------------------------- */

    if (firstName !== undefined) {
      const trimmedFirstName = firstName.trim();

      if (!trimmedFirstName) {
        return res.status(400).json({
          success: false,
          message: "First name cannot be empty.",
        });
      }

      user.firstName = trimmedFirstName;
    }

    /* -----------------------------------------
       VALIDATE LAST NAME
    ----------------------------------------- */

    if (lastName !== undefined) {
      const trimmedLastName = lastName.trim();

      if (!trimmedLastName) {
        return res.status(400).json({
          success: false,
          message: "Last name cannot be empty.",
        });
      }

      user.lastName = trimmedLastName;
    }

    /* -----------------------------------------
       UPDATE EMAIL
       Needs the password, and takes effect only
       after the new address is confirmed.
    ----------------------------------------- */

    if (email !== undefined) {
      const normalizedEmail = String(email).trim().toLowerCase();

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        return res.status(400).json({
          success: false,
          message: "Please enter a valid email address.",
        });
      }

      if (normalizedEmail !== user.email) {
        if (user.authProvider === "google") {
          return res.status(400).json({
            success: false,
            message: "The email of a Google Sign-In account cannot be changed here.",
          });
        }

        // 400 rather than 401: the session itself is still valid.
        if (!currentPassword || !(await user.comparePassword(String(currentPassword)))) {
          return res.status(400).json({
            success: false,
            message: "Enter your current password to change your email address.",
          });
        }

        const existingUser = await User.findOne({
          email: normalizedEmail,
          _id: { $ne: user._id },
        });

        if (existingUser) {
          return res.status(409).json({
            success: false,
            message: "Email address is already in use.",
          });
        }

        user.pendingEmail = normalizedEmail;
        emailChangeToken = user.generateEmailVerificationToken();
      }
    }

    /* -----------------------------------------
       UPDATE AVATAR
    ----------------------------------------- */

    if (avatar !== undefined) {
      user.avatar = avatar || "";
    }

    /* -----------------------------------------
       SAVE USER
    ----------------------------------------- */

    await user.save();

    if (emailChangeToken) {
      const template = verificationEmailTemplate({
        firstName: user.firstName,
        verificationUrl: `${process.env.API_URL}/auth/verify-email/${emailChangeToken}`,
      });

      try {
        await sendEmail({
          to: user.pendingEmail,
          subject: template.subject,
          html: template.html,
        });
      } catch (emailError) {
        console.error("EMAIL_CHANGE_SEND_ERROR:", emailError.message);
        user.pendingEmail = undefined;
        user.emailVerificationToken = undefined;
        user.emailVerificationExpiry = undefined;
        await user.save();
        return res.status(502).json({
          success: false,
          message:
            "The confirmation email could not be sent, so your email address was not changed. Other changes were saved.",
        });
      }
    }

    /* -----------------------------------------
       RESPONSE
    ----------------------------------------- */

    return res.status(200).json({
      success: true,
      message: emailChangeToken
        ? `Profile updated. Open the link sent to ${user.pendingEmail} to confirm your new email address.`
        : "Profile updated successfully.",
      user: sanitizeUser(user),
    });
  } catch (error) {
    console.error("UPDATE_PROFILE_ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update profile.",
    });
  }
};

/* =========================================
   UPLOAD AVATAR
   POST /api/users/avatar
========================================= */

export const uploadAvatarController = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No avatar uploaded.",
      });
    }

    const avatarUrl = `/uploads/${req.file.filename}`;

    return res.status(200).json({
      success: true,
      message: "Avatar uploaded successfully.",
      url: avatarUrl,
    });
  } catch (error) {
    console.error("UPLOAD_AVATAR_ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Avatar upload failed.",
    });
  }
};

