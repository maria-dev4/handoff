import nodemailer from "nodemailer";
import { isDevelopment } from "@/lib/env";

function smtpConfig() {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    return null;
  }

  return {
    host,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: { user, pass },
  };
}

function escapeHtml(value) {
  return String(value).replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character],
  );
}

export async function sendPasswordResetEmail({ to, name, resetUrl }) {
  const config = smtpConfig();

  if (!config) {
    if (isDevelopment()) {
      console.info(`[handoff] Password reset link for ${to}: ${resetUrl}`);
    }
    return { sent: false, reason: "not_configured" };
  }

  const transporter = nodemailer.createTransport(config);
  const safeName = escapeHtml(name);
  const safeUrl = escapeHtml(resetUrl);

  await transporter.sendMail({
    from: process.env.SMTP_FROM || `Handoff <${config.auth.user}>`,
    to,
    subject: "Reset your Handoff password",
    text: [
      `Hi ${name},`,
      "",
      "Use the link below to reset your Handoff password. It expires in 30 minutes.",
      resetUrl,
      "",
      "If you did not request this, you can ignore this email.",
    ].join("\n"),
    html: `
      <div style="background:#f3f5f6;padding:32px;font-family:Arial,Helvetica,sans-serif;color:#1a1d23">
        <div style="max-width:480px;margin:0 auto;background:#ffffff;border:1px solid #e1e4e8;border-radius:14px;padding:32px">
          <p style="margin:0;font-size:18px;font-weight:600">Handoff</p>
          <h1 style="margin:24px 0 8px;font-size:20px;font-weight:600">Reset your password</h1>
          <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#5b6577">
            Hi ${safeName}, use the button below to choose a new password. This link expires in 30 minutes.
          </p>
          <a href="${safeUrl}" style="display:inline-block;background:#2bb5a3;color:#10201e;text-decoration:none;font-size:14px;font-weight:600;padding:12px 20px;border-radius:8px">
            Reset password
          </a>
          <p style="margin:24px 0 0;font-size:12px;line-height:1.6;color:#5b6577">
            If you did not request this, you can ignore this email. Your password will stay the same.
          </p>
        </div>
      </div>
    `,
  });

  return { sent: true };
}
