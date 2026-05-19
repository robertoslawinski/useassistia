import { Resend } from "resend";

export const resend = new Resend(process.env.RESEND_API_KEY);

export const sendEmail = async ({ to, subject, html }) => {
  if (!process.env.RESEND_API_KEY) return { skipped: true };
  return resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL || "UseAssistIA <noreply@useassistia.com>",
    to,
    subject,
    html
  });
};
