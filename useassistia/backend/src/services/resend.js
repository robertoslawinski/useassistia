import { Resend } from "resend";

export const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

export const sendEmail = async ({ to, subject, html }) => {
  if (!resend) return { skipped: true };
  return resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL || "UseAssistIA <noreply@useassistia.com>",
    to,
    subject,
    html
  });
};
