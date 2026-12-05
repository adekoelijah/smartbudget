import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import crypto from "crypto";

const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_TIME_MS = 15 * 60 * 1000;
const EMAIL_VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;
const PASSWORD_RESET_TTL_MS = 30 * 60 * 1000;

const NAME_PATTERN = /^[\p{L}\p{M}][\p{L}\p{M}' .-]*$/u;
const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

// Never included in JSON responses.
const PRIVATE_FIELDS = [
  "password",
  "refreshToken",
  "refreshTokenExpiry",
  "emailVerificationToken",
  "emailVerificationExpiry",
  "passwordResetToken",
  "passwordResetExpiry",
  "loginAttempts",
  "lockUntil",
  "__v",
];

const collapseSpaces = (value) =>
  typeof value === "string" ? value.trim().replace(/\s+/g, " ") : value;

const nameField = (label) => ({
  type: String,
  required: true,
  trim: true,
  minlength: 2,
  maxlength: 40,
  set: collapseSpaces,
  match: [NAME_PATTERN, `${label} can only contain letters, spaces, hyphens and apostrophes`],
});

/* =========================================
   SCHEMA
========================================= */

const userSchema = new mongoose.Schema(
  {
    firstName: nameField("First name"),
    lastName: nameField("Last name"),

    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      match: [EMAIL_PATTERN, "Please provide a valid email address"],
    },

    // Google accounts sign in without a password.
    password: {
      type: String,
      required: [
        function () {
          return this.authProvider !== "google";
        },
        "Password is required.",
      ],
      minlength: 8,
      maxlength: 128,
      select: false,
    },

    authProvider: {
      type: String,
      enum: ["local", "google"],
      default: "local",
    },

    /* PROFILE */
    avatar: { type: String, default: null },
    profileCompleted: { type: Boolean, default: false },

    role: {
      type: String,
      enum: ["admin", "user", "viewer"],
      default: "user",
    },

    status: {
      type: String,
      enum: ["active", "inactive", "suspended"],
      default: "active",
    },

    /* EMAIL VERIFICATION */
    isEmailVerified: { type: Boolean, default: false, index: true },
    lastVerificationEmailSent: { type: Date, default: null },
    // When the owner was last told that someone tried to register their address.
    lastSignupNoticeAt: { type: Date, default: null },
    // New address awaiting confirmation; `email` changes once it is verified.
    pendingEmail: { type: String, trim: true, lowercase: true },
    emailVerificationToken: { type: String, select: false },
    emailVerificationExpiry: { type: Date, select: false },

    /* PASSWORD AND SESSION TOKENS */
    passwordResetToken: { type: String, select: false },
    passwordResetExpiry: { type: Date, select: false },
    lastPasswordResetSent: { type: Date, default: null },
    passwordChangedAt: { type: Date },
    refreshToken: { type: String, select: false },
    refreshTokenExpiry: { type: Date, select: false },

    /* SIGN-IN SECURITY */
    loginAttempts: { type: Number, default: 0 },
    lockUntil: Date,
    lastLogin: Date,
    lastLoginIP: String,
    lastLoginDevice: String,
    loginCount: { type: Number, default: 0 },

    /* SETTINGS */
    // Written key by key from an allow-list in notificationController.
    notificationSettings: { type: mongoose.Schema.Types.Mixed },

    preferences: {
      theme: { type: String, enum: ["light", "dark"], default: "light" },
      notificationsEnabled: { type: Boolean, default: true },
      twoFactorEnabled: { type: Boolean, default: false },
    },
  },
  { timestamps: true }
);

// `email` is already indexed through `unique`.
userSchema.index({ emailVerificationToken: 1 });
userSchema.index({ passwordResetToken: 1 });
userSchema.index({ authProvider: 1 });

/* =========================================
   VIRTUALS AND SERIALIZATION
========================================= */

// A query may select only some fields, so either name can be missing.
userSchema.virtual("fullName").get(function () {
  return [this.firstName, this.lastName].filter(Boolean).join(" ");
});

userSchema.virtual("initials").get(function () {
  return `${this.firstName?.[0] ?? ""}${this.lastName?.[0] ?? ""}`;
});

userSchema.set("toJSON", {
  virtuals: true,
  transform(_doc, ret) {
    for (const field of PRIVATE_FIELDS) {
      delete ret[field];
    }
    return ret;
  },
});

/* =========================================
   PASSWORDS
========================================= */

userSchema.pre("save", async function () {
  if (!this.isModified("password") || !this.password) return;

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.password) return false;
  return bcrypt.compare(candidatePassword, this.password);
};

/* =========================================
   ACCOUNT LOCK
========================================= */

userSchema.methods.isLocked = function () {
  return Boolean(this.lockUntil && this.lockUntil > Date.now());
};

// Resolves to true for the one attempt that pauses the account.
userSchema.methods.incLoginAttempts = async function () {
  if (this.lockUntil && this.lockUntil < Date.now()) {
    await this.updateOne({ $set: { loginAttempts: 1, lockUntil: null } });
    return false;
  }

  // The limit is checked against the stored count, because parallel requests
  // each hold an older copy of this document.
  const updated = await this.constructor.findByIdAndUpdate(
    this._id,
    { $inc: { loginAttempts: 1 } },
    { new: true, projection: { loginAttempts: 1 } }
  );

  if (!updated || updated.loginAttempts < MAX_LOGIN_ATTEMPTS) return false;

  await this.updateOne({ $set: { lockUntil: Date.now() + LOCK_TIME_MS } });
  return updated.loginAttempts === MAX_LOGIN_ATTEMPTS;
};

userSchema.methods.resetLoginAttempts = async function () {
  await this.updateOne({ $set: { loginAttempts: 0, lockUntil: null } });
};

/* =========================================
   ONE-TIME TOKENS
   Only the hash is stored; the raw token is emailed to the user.
========================================= */

const createToken = (ttlMs) => {
  const token = crypto.randomBytes(32).toString("hex");

  return {
    token,
    hash: crypto.createHash("sha256").update(token).digest("hex"),
    expiresAt: Date.now() + ttlMs,
  };
};

userSchema.methods.generateEmailVerificationToken = function () {
  const { token, hash, expiresAt } = createToken(EMAIL_VERIFICATION_TTL_MS);

  this.emailVerificationToken = hash;
  this.emailVerificationExpiry = expiresAt;

  return token;
};

userSchema.methods.generatePasswordResetToken = function () {
  const { token, hash, expiresAt } = createToken(PASSWORD_RESET_TTL_MS);

  this.passwordResetToken = hash;
  this.passwordResetExpiry = expiresAt;

  return token;
};

const User = mongoose.models.User || mongoose.model("User", userSchema);

export default User;
