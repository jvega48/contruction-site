"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireInvoicing } from "@/lib/invoicing/session";

const text = (max: number) =>
  z.string().trim().max(max).optional().nullable().transform((v) => (v ? v : null));

const customerSchema = z
  .object({
    customerType: z.enum(["INDIVIDUAL", "BUSINESS"]),
    contactName: z.string().trim().min(1, "Enter the customer's name.").max(200),
    companyName: text(200),
    phone: text(40),
    email: z
      .string()
      .trim()
      .max(200)
      .optional()
      .nullable()
      .transform((v) => (v ? v.toLowerCase() : null))
      .refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Enter a valid email address or leave it empty."),
    address: text(500),
    serviceAddress: text(500),
    notes: text(4000),
  })
  .refine((v) => v.customerType !== "BUSINESS" || v.companyName, {
    message: "Enter the business name.",
    path: ["companyName"],
  });

export type CustomerInput = z.input<typeof customerSchema>;
export type CustomerResult = {
  error?: string;
  duplicates?: { id: string; label: string }[];
  customer?: { id: string; label: string; serviceAddress: string | null };
};

function digits(phone: string | null) {
  return (phone ?? "").replace(/\D/g, "").slice(-10);
}

function label(c: { contactName: string; companyName: string | null; customerType: string }) {
  return c.customerType === "BUSINESS" && c.companyName ? `${c.companyName} (${c.contactName})` : c.contactName;
}

/** Same email, same phone number, or same name: likely the same customer. */
async function findDuplicates(input: z.output<typeof customerSchema>, excludeId?: string) {
  const or: object[] = [{ contactName: { equals: input.contactName, mode: "insensitive" } }];
  if (input.email) or.push({ email: { equals: input.email, mode: "insensitive" } });
  if (input.companyName) or.push({ companyName: { equals: input.companyName, mode: "insensitive" } });
  const phone = digits(input.phone);
  const candidates = await prisma.client.findMany({
    where: { OR: [...or, ...(phone.length >= 7 ? [{ phone: { contains: phone.slice(-4) } }] : [])], NOT: excludeId ? { id: excludeId } : undefined },
    take: 20,
  });
  return candidates
    .filter(
      (c) =>
        c.contactName.toLowerCase() === input.contactName.toLowerCase() ||
        (input.email && c.email?.toLowerCase() === input.email) ||
        (input.companyName && c.companyName?.toLowerCase() === input.companyName.toLowerCase()) ||
        (phone.length >= 7 && digits(c.phone) === phone),
    )
    .map((c) => ({ id: c.id, label: label(c) }));
}

export async function createCustomer(raw: CustomerInput, opts: { allowDuplicate?: boolean } = {}): Promise<CustomerResult> {
  await requireInvoicing("customers.edit");
  const parsed = customerSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  if (!opts.allowDuplicate) {
    const duplicates = await findDuplicates(parsed.data);
    if (duplicates.length) return { error: "A customer with the same name, email or phone already exists.", duplicates };
  }
  const c = await prisma.client.create({ data: { ...parsed.data, stage: "WON", source: "Invoicing" } });
  revalidatePath("/admin/customers");
  return { customer: { id: c.id, label: label(c), serviceAddress: c.serviceAddress } };
}

export async function updateCustomer(id: string, raw: CustomerInput): Promise<CustomerResult> {
  await requireInvoicing("customers.edit");
  const parsed = customerSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const c = await prisma.client.update({ where: { id }, data: parsed.data });
  revalidatePath("/admin/customers");
  revalidatePath(`/admin/customers/${id}`);
  return { customer: { id: c.id, label: label(c), serviceAddress: c.serviceAddress } };
}

/** For the customer picker in the invoice form. */
export async function searchCustomers(query: string) {
  await requireInvoicing("invoices.view");
  const q = query.trim();
  const rows = await prisma.client.findMany({
    where: q
      ? {
          OR: [
            { contactName: { contains: q, mode: "insensitive" } },
            { companyName: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
            { phone: { contains: q } },
          ],
        }
      : undefined,
    orderBy: { updatedAt: "desc" },
    take: 20,
  });
  return rows.map((c) => ({
    id: c.id,
    label: label(c),
    detail: [c.phone, c.email, c.address].filter(Boolean).join(" · "),
    serviceAddress: c.serviceAddress,
  }));
}
