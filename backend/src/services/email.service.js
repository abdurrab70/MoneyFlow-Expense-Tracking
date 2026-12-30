import nodemailer from "nodemailer";
import { AppError } from "../utils/appError.js";

let transporter;
function getTransporter() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS) {
    throw new AppError(
      "Email delivery is not configured. Set SMTP_HOST, SMTP_PORT, SMTP_USER and SMTP_PASS.",
      503,
      "EMAIL_NOT_CONFIGURED",
    );
  }
  if (!transporter) {
    const port = Number(SMTP_PORT);
    transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port,
      secure: process.env.SMTP_SECURE
        ? process.env.SMTP_SECURE === "true"
        : port === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });
  }
  return transporter;
}

export async function sendPasswordResetEmail({ to, name, resetUrl }) {
  const mailer = getTransporter();
  await mailer.verify();
  const from = process.env.EMAIL_FROM || process.env.SMTP_USER;
  const result = await mailer.sendMail({
    from: `MoneyFlow <${from}>`,
    to,
    subject: "Reset your MoneyFlow password",
    text: `Hello ${name},\n\nUse this link to reset your MoneyFlow password. It expires in 15 minutes and can only be used once:\n${resetUrl}\n\nIf you did not request this, you can ignore this email.`,
    html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#26332d"><h1 style="color:#367a4c">MoneyFlow</h1><h2>Reset your password</h2><p>Hello ${escapeHtml(name)},</p><p>We received a request to reset your MoneyFlow password.</p><p><a href="${resetUrl}" style="display:inline-block;background:#367a4c;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none">Reset password</a></p><p>This link expires in 15 minutes and can only be used once.</p><p>If you did not request this, you can safely ignore this email.</p></div>`,
  });
  if (!result.accepted?.length)
    throw new Error("SMTP did not accept the recipient address.");
  return result;
}

function escapeHtml(value = "") {
  return String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ],
  );
}
