import bcrypt from "bcryptjs";
import { OAuth2Client } from "google-auth-library";
import User from "../models/User.js";
import { signToken, setAuthCookie, clearAuthCookie } from "../utils/token.js";
import { toSafeUser } from "../utils/safeUser.js";
import { AppError } from "../utils/appError.js";
import crypto from "node:crypto";
import { sendPasswordResetEmail } from "../services/email.service.js";

const googleClient = new OAuth2Client();
const SALT_ROUNDS = 12;

export async function signup(req, res) {
  const { name, email, password } = req.body;
  const existing = await User.exists({ email });
  if (existing)
    throw new AppError(
      "An account with this email already exists.",
      409,
      "EMAIL_ALREADY_REGISTERED",
    );

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await User.create({ name, email, password: hashedPassword });
  setAuthCookie(res, signToken(user._id, user.tokenVersion || 0));
  res.status(201).json({ success: true, user: toSafeUser(user) });
}

export async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select("+password +tokenVersion");
  // Same response for unknown email and incorrect password to reduce account enumeration.
  const passwordMatches = user?.password
    ? await bcrypt.compare(password, user.password)
    : false;
  if (!user || !passwordMatches) {
    throw new AppError(
      "Invalid email or password.",
      401,
      "INVALID_CREDENTIALS",
    );
  }
  setAuthCookie(res, signToken(user._id, user.tokenVersion || 0));
  res.json({ success: true, user: toSafeUser(user) });
}

export async function googleLogin(req, res) {
  if (!process.env.GOOGLE_CLIENT_ID) {
    throw new AppError(
      "Google sign-in is not configured.",
      503,
      "GOOGLE_AUTH_NOT_CONFIGURED",
    );
  }
  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: req.body.credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    payload = ticket.getPayload();
  } catch {
    throw new AppError(
      "Google credential is invalid or expired.",
      401,
      "GOOGLE_CREDENTIAL_INVALID",
    );
  }
  if (!payload?.sub || !payload.email || payload.email_verified !== true) {
    throw new AppError(
      "Google account could not be verified.",
      401,
      "GOOGLE_ACCOUNT_UNVERIFIED",
    );
  }

  const email = payload.email.toLowerCase();
  let user = await User.findOne({
    $or: [{ googleId: payload.sub }, { email }],
  }).select("+googleId +tokenVersion");
  if (!user) {
    user = await User.create({
      name: payload.name || "MoneyFlow User",
      email,
      googleId: payload.sub,
      avatar: payload.picture || "",
    });
  } else if (user.googleId && user.googleId !== payload.sub) {
    throw new AppError(
      "This email is linked to another sign-in method.",
      409,
      "ACCOUNT_LINK_CONFLICT",
    );
  } else if (!user.googleId) {
    // Google has asserted ownership of this verified email; link the provider to this account.
    user.googleId = payload.sub;
    if (!user.avatar && payload.picture) user.avatar = payload.picture;
    await user.save();
  }

  setAuthCookie(res, signToken(user._id, user.tokenVersion || 0));
  res.json({ success: true, user: toSafeUser(user) });
}

export async function getCurrentUser(req, res) {
  res.json({ success: true, user: toSafeUser(req.user) });
}

export async function logout(req, res) {
  // Revoke all JWTs issued before this logout. This app currently uses account-wide session revocation.
  req.user.tokenVersion = (req.user.tokenVersion || 0) + 1;
  await req.user.save();
  clearAuthCookie(res);
  res.json({ success: true, message: "Logged out successfully." });
}

export async function updateProfile(req, res) {
  const { name, avatar, theme } = req.body;
  if (name !== undefined) req.user.name = name;
  if (avatar !== undefined) req.user.avatar = avatar;
  if (theme !== undefined) req.user.theme = theme;
  await req.user.save();
  res.json({ success: true, user: toSafeUser(req.user) });
}

export async function changePassword(req, res) {
  const user = await User.findById(req.user._id).select(
    "+password +tokenVersion",
  );
  if (!user.password)
    throw new AppError(
      "This account uses Google sign-in and has no local password.",
      400,
      "PASSWORD_NOT_CONFIGURED",
    );
  const matches = await bcrypt.compare(req.body.currentPassword, user.password);
  if (!matches)
    throw new AppError(
      "Current password is incorrect.",
      401,
      "CURRENT_PASSWORD_INVALID",
    );
  user.password = await bcrypt.hash(req.body.newPassword, SALT_ROUNDS);
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();
  setAuthCookie(res, signToken(user._id, user.tokenVersion));
  res.json({ success: true, message: "Password updated successfully." });
}

const RESET_TOKEN_TTL_MS = 15 * 60 * 1000;

export async function forgotPassword(req, res) {
  const email = req.body.email.toLowerCase();
  const user = await User.findOne({ email }).select(
    "+password +googleId +passwordResetToken +passwordResetExpires",
  );
  if (user && !user.password && user.googleId) {
    return res.json({
      success: true,
      method: "google",
      message:
        "This account uses Google sign-in. Continue with Google to access your MoneyFlow account; there is no separate MoneyFlow password to reset.",
    });
  }
  if (!user || !user.password) {
    return res.json({
      success: true,
      method: "email",
      message:
        "If a password-based account exists for that email, reset instructions will be sent shortly.",
    });
  }

  const rawToken = crypto.randomBytes(32).toString("hex");
  user.passwordResetToken = crypto
    .createHash("sha256")
    .update(rawToken)
    .digest("hex");
  user.passwordResetExpires = new Date(Date.now() + RESET_TOKEN_TTL_MS);
  await user.save();

  const clientOrigin = (process.env.CLIENT_URL || "")
    .split(",")[0]
    .trim()
    .replace(/\/+$/, "");
  if (!clientOrigin)
    throw new AppError(
      "Password reset email is not configured: CLIENT_URL is missing.",
      503,
      "EMAIL_NOT_CONFIGURED",
    );
  const resetUrl = `${clientOrigin}/reset-password/${rawToken}`;
  try {
    await sendPasswordResetEmail({ to: user.email, name: user.name, resetUrl });
    console.info(
      `[email] Password reset email accepted by SMTP for ${user.email}`,
    );
  } catch (error) {
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();
    console.error("[email] Password reset delivery failed", {
      code: error.code,
      command: error.command,
      responseCode: error.responseCode,
      message: error.message,
    });
    if (error.code === "EMAIL_NOT_CONFIGURED") throw error;
    throw new AppError(
      "We could not send the reset email. Please check the SMTP configuration and try again.",
      503,
      "EMAIL_DELIVERY_FAILED",
    );
  }
  res.json({
    success: true,
    message:
      "Password reset email accepted by the mail server. Check your inbox and spam folder.",
  });
}

export async function resetPassword(req, res) {
  const hashedToken = crypto
    .createHash("sha256")
    .update(req.body.token)
    .digest("hex");
  const password = await bcrypt.hash(req.body.password, SALT_ROUNDS);

  // Atomic compare-and-set makes the reset token single-use, including concurrent requests.
  const user = await User.findOneAndUpdate(
    {
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: new Date() },
    },
    {
      $set: { password },
      $unset: { passwordResetToken: 1, passwordResetExpires: 1 },
      $inc: { tokenVersion: 1 },
    },
    { new: true, runValidators: true },
  ).select("+tokenVersion");

  if (!user)
    throw new AppError(
      "This password reset link is invalid or has expired. Request a new one.",
      400,
      "RESET_TOKEN_INVALID",
    );

  clearAuthCookie(res);
  res.json({
    success: true,
    message:
      "Password reset successfully. Please log in with your new password.",
  });
}
