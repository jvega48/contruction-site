"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireInvoicing } from "@/lib/invoicing/session";
import { MoneyInputError, parseScaled, PRICE_PLACES } from "@/lib/invoicing/money";

const schema = z.object({
  name: z.string().trim().min(1, "Enter a name.").max(200),
  description: z.string().trim().max(1000).transform((v) => v || null),
  kind: z.enum(["MATERIAL", "LABOR", "EQUIPMENT", "OTHER"]),
  unit: z.string().trim().min(1, "Enter a unit, like ea, sq ft or hr.").max(30),
  unitPrice: z.string().trim(),
  category: z.string().trim().max(100).transform((v) => v || null),
  sku: z.string().trim().max(100).transform((v) => v || null),
  active: z.boolean(),
});

function fromForm(formData: FormData) {
  return {
    name: String(formData.get("name") ?? ""),
    description: String(formData.get("description") ?? ""),
    kind: String(formData.get("kind") ?? "MATERIAL"),
    unit: String(formData.get("unit") ?? ""),
    unitPrice: String(formData.get("unitPrice") ?? ""),
    category: String(formData.get("category") ?? ""),
    sku: String(formData.get("sku") ?? ""),
    active: formData.get("active") !== "off",
  };
}

function priceString(v: string) {
  const n = parseScaled(v || "0", PRICE_PLACES, "Default price").toString().padStart(5, "0");
  return `${n.slice(0, -4)}.${n.slice(-4)}`;
}

/** Saving a catalog item never changes invoices that already use it. */
export async function saveCatalogItem(formData: FormData): Promise<{ error?: string; ok?: boolean }> {
  await requireInvoicing("catalog.edit");
  const parsed = schema.safeParse(fromForm(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  let unitPrice: string;
  try {
    unitPrice = priceString(parsed.data.unitPrice);
  } catch (e) {
    return { error: e instanceof MoneyInputError ? e.message : "Enter a valid price." };
  }
  const id = String(formData.get("id") ?? "");
  const data = { ...parsed.data, unitPrice };
  if (id) await prisma.catalogItem.update({ where: { id }, data });
  else await prisma.catalogItem.create({ data });
  revalidatePath("/admin/invoices/catalog");
  return { ok: true };
}

export async function setCatalogItemActive(id: string, active: boolean) {
  await requireInvoicing("catalog.edit");
  await prisma.catalogItem.update({ where: { id }, data: { active } });
  revalidatePath("/admin/invoices/catalog");
  return { ok: true };
}

/** For the invoice line picker. */
export async function searchCatalog(query: string) {
  await requireInvoicing("invoices.view");
  const q = query.trim();
  const rows = await prisma.catalogItem.findMany({
    where: {
      active: true,
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { sku: { contains: q, mode: "insensitive" } },
              { category: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: { name: "asc" },
    take: 25,
  });
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    description: r.description,
    kind: r.kind,
    unit: r.unit,
    unitPrice: r.unitPrice.toString(),
    category: r.category,
    sku: r.sku,
  }));
}
