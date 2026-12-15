"use server";

import { z } from "zod";
import { adminNotificationRecipient, escapeHtml, sendEmail } from "@/lib/email";

const applicationSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Enter a valid email"),
  position: z.string().min(1, "Position is required"),
  resume: z.string().url("Enter a valid URL").optional().or(z.literal("")),
  message: z.string().optional(),
});

export type CareersFormState = {
  success?: boolean;
  error?: string;
};

export async function submitApplication(
  _prevState: CareersFormState,
  formData: FormData
): Promise<CareersFormState> {
  const parsed = applicationSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    position: formData.get("position"),
    resume: formData.get("resume"),
    message: formData.get("message"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid submission" };
  }

  const { name, email, position, resume, message } = parsed.data;
  const admin = adminNotificationRecipient();

  if (admin) {
    await sendEmail({
      to: admin,
      subject: `New job application: ${position} — ${name}`,
      replyTo: email,
      html: `
        <h2>New job application</h2>
        <p><strong>Name:</strong> ${escapeHtml(name)}</p>
        <p><strong>Email:</strong> ${escapeHtml(email)}</p>
        <p><strong>Position:</strong> ${escapeHtml(position)}</p>
        <p><strong>Resume:</strong> ${resume ? escapeHtml(resume) : "Not provided"}</p>
        <p><strong>Message:</strong></p>
        <p>${escapeHtml(message || "").replace(/\n/g, "<br />") || "None"}</p>
      `,
    });
  } else {
    console.log("New job application:", parsed.data);
  }

  return { success: true };
}
