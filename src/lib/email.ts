import { resend } from "./resend";
import { company } from "./nav";

/** Whether outgoing email (Resend) is configured, so forms can really send. */
export function isEmailConfigured() {
  return resend !== null;
}

const FROM =
  process.env.RESEND_FROM_EMAIL || `${company.name} <${company.email}>`;

/**
 * Inbox that receives contact-form, job-application, estimate-response and
 * service-request notifications. Defaults to the official company address
 * (info@jlrrconstruction.com); ADMIN_NOTIFICATION_EMAIL overrides it.
 */
export function adminNotificationRecipient() {
  return process.env.ADMIN_NOTIFICATION_EMAIL || company.email;
}

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function sendEmail({
  to,
  subject,
  html,
  replyTo,
  attachments,
}: {
  to: string;
  subject: string;
  html: string;
  attachments?: { filename: string; content: Buffer }[];
  /** Where replies go. Defaults to the official company inbox. */
  replyTo?: string;
}) {
  if (!resend) {
    console.log(`[email:not-configured] to=${to} subject="${subject}"`);
    return { skipped: true };
  }

  try {
    await resend.emails.send({ from: FROM, to, subject, html, replyTo: replyTo ?? company.email, attachments });
    return { success: true };
  } catch (error) {
    console.error("Failed to send email:", error);
    return { error: error instanceof Error ? error.message : "Failed to send email" };
  }
}
