"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireInvoicing } from "@/lib/invoicing/session";
import { MoneyInputError } from "@/lib/invoicing/money";
import { numberingSchema, saveNumbering, saveSettings, settingsSchema } from "@/lib/invoicing/service";
import { MAX_UPLOAD_BYTES, putFile, sniffImage, storageDriver, STORAGE_NOT_CONFIGURED } from "@/lib/invoicing/storage";

type Result = { error?: string; ok?: boolean };

export async function saveInvoiceDefaults(formData: FormData): Promise<Result> {
  await requireInvoicing("settings.edit");
  const parsed = settingsSchema.safeParse({
    defaultDueDays: formData.get("defaultDueDays"),
    defaultTaxRate: String(formData.get("defaultTaxRate") ?? "0"),
    paymentInstructions: String(formData.get("paymentInstructions") ?? ""),
    terms: String(formData.get("terms") ?? ""),
    customerNotes: String(formData.get("customerNotes") ?? ""),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  try {
    await saveSettings(parsed.data);
  } catch (e) {
    if (e instanceof MoneyInputError) return { error: e.message };
    throw e;
  }
  revalidatePath("/admin/invoices/settings");
  return { ok: true };
}

export async function saveInvoiceNumbering(formData: FormData): Promise<Result> {
  await requireInvoicing("settings.edit");
  const parsed = numberingSchema.safeParse({
    prefix: formData.get("prefix") ?? "",
    nextNumber: formData.get("nextNumber"),
    padding: formData.get("padding"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  await saveNumbering(parsed.data);
  revalidatePath("/admin/invoices/settings");
  return { ok: true };
}

const branchSchema = z.object({
  name: z.string().trim().min(1, "Enter a branch name.").max(120),
  companyName: z.string().trim().min(1, "Enter the company name as it should print.").max(200),
  address: z.string().trim().min(1, "Enter the branch address.").max(500),
  phone: z.string().trim().max(40).transform((v) => v || null),
  email: z
    .string()
    .trim()
    .max(200)
    .transform((v) => v || null)
    .refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Enter a valid email address."),
  licenseInfo: z.string().trim().max(300).transform((v) => v || null),
  otherInfo: z.string().trim().max(500).transform((v) => v || null),
  active: z.boolean(),
  isDefault: z.boolean(),
});

export async function saveBranch(formData: FormData): Promise<Result> {
  await requireInvoicing("settings.edit");
  const parsed = branchSchema.safeParse({
    name: formData.get("name") ?? "",
    companyName: formData.get("companyName") ?? "",
    address: formData.get("address") ?? "",
    phone: formData.get("phone") ?? "",
    email: formData.get("email") ?? "",
    licenseInfo: formData.get("licenseInfo") ?? "",
    otherInfo: formData.get("otherInfo") ?? "",
    active: formData.get("active") === "on",
    isDefault: formData.get("isDefault") === "on",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const id = String(formData.get("id") ?? "");
  const data = parsed.data;
  if (data.isDefault && !data.active) return { error: "The default branch must be active." };

  // Check the logo before saving anything, so a bad file changes nothing.
  const logo = formData.get("logo");
  let logoUpload: { bytes: Uint8Array; type: string; ext: string } | null = null;
  if (logo instanceof File && logo.size > 0) {
    if (!storageDriver()) return { error: STORAGE_NOT_CONFIGURED };
    if (logo.size > MAX_UPLOAD_BYTES) return { error: "The logo is too large (4 MB max)." };
    const bytes = new Uint8Array(await logo.arrayBuffer());
    const kind = sniffImage(bytes);
    if (!kind) return { error: "The logo must be a JPEG or PNG image." };
    logoUpload = { bytes, type: kind.type, ext: kind.ext };
  }

  const branch = await prisma.$transaction(async (tx) => {
    if (data.isDefault) await tx.companyBranch.updateMany({ data: { isDefault: false } });
    return id ? tx.companyBranch.update({ where: { id }, data }) : tx.companyBranch.create({ data });
  });
  if (!(await prisma.companyBranch.findFirst({ where: { isDefault: true } }))) {
    await prisma.companyBranch.update({ where: { id: branch.id }, data: { isDefault: true } });
  }

  if (logoUpload) {
    const path = `branches/${branch.id}/${randomUUID()}.${logoUpload.ext}`;
    await putFile(path, logoUpload.bytes, logoUpload.type);
    await prisma.companyBranch.update({ where: { id: branch.id }, data: { logoPath: path } });
    // Old logo files are kept: invoices issued earlier still print with them.
  } else if (formData.get("removeLogo") === "on" && branch.logoPath) {
    await prisma.companyBranch.update({ where: { id: branch.id }, data: { logoPath: null } });
  }
  revalidatePath("/admin/invoices/settings");
  return { ok: true };
}
