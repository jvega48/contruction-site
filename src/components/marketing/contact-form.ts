"use server";

import { z } from "zod";
import { adminNotificationRecipient, escapeHtml, sendEmail } from "@/lib/email";
import { company } from "@/lib/nav";

const contactSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Enter a valid email"),
  phone: z.string().optional(),
  message: z.string().min(10, "Message must be at least 10 characters"),
});

export type ContactFormState = {
  success?: boolean;
  error?: string;
};

export async function submitContactForm(
  _prevState: ContactFormState,
  formData: FormData
): Promise<ContactFormState> {
  const parsed = contactSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    message: formData.get("message"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid submission" };
  }

  const { name, email, phone, message } = parsed.data;

  // Never tell a visitor their message was received unless it was sent.
  const result = await sendEmail({
    to: adminNotificationRecipient(),
    subject: `New contact form submission from ${name}`,
    replyTo: email,
    html: `
      <h2>New contact form submission</h2>
      <p><strong>Name:</strong> ${escapeHtml(name)}</p>
      <p><strong>Email:</strong> ${escapeHtml(email)}</p>
      <p><strong>Phone:</strong> ${escapeHtml(phone || "Not provided")}</p>
      <p><strong>Message:</strong></p>
      <p>${escapeHtml(message).replace(/\n/g, "<br />")}</p>
    `,
  });
  if (!("success" in result)) {
    return { error: `Your message could not be sent. Please email ${company.email} or call ${company.phone}.` };
  }

  return { success: true };
}
