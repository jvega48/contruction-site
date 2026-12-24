import { randomBytes, randomUUID } from "node:crypto";
import { estimateLinesTotal } from "@/lib/estimate-math";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { company } from "@/lib/nav";
import type { Prisma } from "@/generated/prisma/client";
import type { InvoiceStatus, PaymentMethod } from "@/generated/prisma/enums";
import {
  calculateInvoice,
  centsToDecimalString,
  formatCents,
  MoneyInputError,
  parseScaled,
  PRICE_PLACES,
  QTY_PLACES,
  toCents,
  type LineKind,
} from "./money";

/** A user-facing problem (bad input, wrong state). Its message is safe to show. */
export class InvoiceError extends Error {}

type Tx = Prisma.TransactionClient;

// ---------------------------------------------------------------- settings

export type InvoicingSettings = {
  defaultDueDays: number;
  defaultTaxRate: string;
  paymentInstructions: string;
  terms: string;
  customerNotes: string;
};

const SETTINGS_KEY = "invoicing";
const DEFAULT_SETTINGS: InvoicingSettings = {
  defaultDueDays: 30,
  defaultTaxRate: "0",
  // Left empty on purpose: payment methods, bank details and terms are the
  // company's to write. Nothing is invented here.
  paymentInstructions: "",
  terms: "",
  customerNotes: "",
};

export async function getSettings(): Promise<InvoicingSettings> {
  const row = await prisma.setting.findUnique({ where: { key: SETTINGS_KEY } });
  return { ...DEFAULT_SETTINGS, ...((row?.value as Partial<InvoicingSettings>) ?? {}) };
}

export const settingsSchema = z.object({
  defaultDueDays: z.coerce.number().int().min(0).max(365),
  defaultTaxRate: z.string().trim().max(10),
  paymentInstructions: z.string().max(2000),
  terms: z.string().max(4000),
  customerNotes: z.string().max(2000),
});

export async function saveSettings(input: InvoicingSettings) {
  parseScaled(input.defaultTaxRate || "0", 3, "Default tax rate");
  await prisma.setting.upsert({
    where: { key: SETTINGS_KEY },
    create: { key: SETTINGS_KEY, value: input },
    update: { value: input },
  });
}

// ---------------------------------------------------------------- branches

/** The first branch is created from the company's confirmed details only. */
export async function ensureDefaultBranch() {
  const count = await prisma.companyBranch.count();
  if (count > 0) return;
  await prisma.companyBranch.create({
    data: {
      name: "Main office",
      companyName: company.name,
      address: company.address,
      phone: company.phone,
      email: company.email,
      licenseInfo: company.license,
      isDefault: true,
    },
  });
}

// ---------------------------------------------------------------- numbering

const COUNTER_ID = "default";

export async function getNumbering() {
  const row = await prisma.invoiceCounter.findUnique({ where: { id: COUNTER_ID } });
  return row ?? { id: COUNTER_ID, prefix: "INV-", nextNumber: 1001, padding: 4 };
}

export function formatInvoiceNumber(prefix: string, n: number, padding: number) {
  return `${prefix}${String(n).padStart(padding, "0")}`;
}

/**
 * Takes the next invoice number with one atomic UPDATE … RETURNING, so two
 * people creating invoices at the same moment always get different numbers.
 * Numbers already used (for example by older invoices) are skipped.
 */
async function takeInvoiceNumber(tx: Tx): Promise<string> {
  await tx.$executeRaw`
    INSERT INTO "InvoiceCounter" ("id", "prefix", "nextNumber", "padding", "updatedAt")
    VALUES (${COUNTER_ID}, 'INV-', 1001, 4, NOW())
    ON CONFLICT ("id") DO NOTHING`;
  for (let attempt = 0; attempt < 1000; attempt++) {
    const [row] = await tx.$queryRaw<{ prefix: string; n: number; padding: number }[]>`
      UPDATE "InvoiceCounter" SET "nextNumber" = "nextNumber" + 1, "updatedAt" = NOW()
      WHERE "id" = ${COUNTER_ID}
      RETURNING "prefix", "nextNumber" - 1 AS n, "padding"`;
    const number = formatInvoiceNumber(row.prefix, Number(row.n), Number(row.padding));
    const taken = await tx.invoice.findUnique({ where: { number }, select: { id: true } });
    if (!taken) return number;
  }
  throw new InvoiceError("Could not find a free invoice number. Check the numbering settings.");
}

export const numberingSchema = z.object({
  prefix: z.string().trim().max(12).regex(/^[A-Za-z0-9-_/]*$/, "Use letters, numbers, - _ or / in the prefix."),
  nextNumber: z.coerce.number().int().min(1).max(99_999_999),
  padding: z.coerce.number().int().min(1).max(10),
});

export async function saveNumbering(input: z.infer<typeof numberingSchema>) {
  await prisma.invoiceCounter.upsert({
    where: { id: COUNTER_ID },
    create: { id: COUNTER_ID, ...input },
    update: input,
  });
}

// ---------------------------------------------------------------- events

async function logEvent(
  tx: Tx,
  invoiceId: string,
  userId: string | null,
  type: string,
  opts: { from?: InvoiceStatus; to?: InvoiceStatus; message?: string; metadata?: Prisma.InputJsonValue } = {},
) {
  await tx.invoiceEvent.create({
    data: {
      invoiceId,
      userId,
      type,
      fromStatus: opts.from,
      toStatus: opts.to,
      message: opts.message,
      metadata: opts.metadata,
    },
  });
}

// ---------------------------------------------------------------- status

export const OPEN_STATUSES: InvoiceStatus[] = ["SENT", "PARTIAL", "OVERDUE"];

/** Overdue is worked out from the due date rather than stored by a timer. */
export function effectiveStatus(inv: { status: InvoiceStatus; dueDate: Date | null }, now = new Date()): InvoiceStatus {
  if ((inv.status === "SENT" || inv.status === "PARTIAL") && inv.dueDate) {
    if (inv.dueDate.getTime() < companyToday(now).getTime()) return "OVERDUE";
  }
  return inv.status;
}

/** The company works in California time. Calendar dates are stored at 12:00 UTC of that day. */
export const COMPANY_TIME_ZONE = "America/Los_Angeles";

export function companyToday(now = new Date()): Date {
  const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: COMPANY_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  return new Date(`${ymd}T12:00:00Z`);
}

function addDays(d: Date, days: number) {
  return new Date(d.getTime() + days * 86_400_000);
}

// ---------------------------------------------------------------- drafts

export async function createDraft(opts: { clientId: string; branchId: string | null; userId: string }) {
  const [client, settings] = await Promise.all([
    prisma.client.findUnique({ where: { id: opts.clientId } }),
    getSettings(),
  ]);
  if (!client) throw new InvoiceError("Choose a customer first.");
  if (opts.branchId) {
    const branch = await prisma.companyBranch.findUnique({ where: { id: opts.branchId } });
    if (!branch || !branch.active) throw new InvoiceError("Choose an active branch.");
  }
  const today = companyToday();
  return prisma.$transaction(async (tx) => {
    const invoice = await tx.invoice.create({
      data: {
        number: await takeInvoiceNumber(tx),
        clientId: client.id,
        branchId: opts.branchId,
        status: "DRAFT",
        lineItems: [],
        subtotal: 0,
        total: 0,
        invoiceDate: today,
        dueDate: addDays(today, settings.defaultDueDays),
        jobAddress: client.serviceAddress,
        taxEnabled: false,
        taxRate: settings.defaultTaxRate || "0",
        notes: settings.customerNotes || null,
        paymentInstructions: settings.paymentInstructions || null,
        terms: settings.terms || null,
        createdById: opts.userId,
        updatedById: opts.userId,
      },
    });
    await logEvent(tx, invoice.id, opts.userId, "created", { to: "DRAFT" });
    return invoice;
  });
}

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null));

const dateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date.")
  .transform((v) => new Date(`${v}T12:00:00Z`));

export const draftSchema = z.object({
  clientId: z.string().uuid("Choose a customer."),
  branchId: z.string().uuid().nullable(),
  invoiceDate: dateString,
  dueDate: dateString.nullable(),
  projectName: optionalText(200),
  jobAddress: optionalText(500),
  poNumber: optionalText(100),
  notes: optionalText(4000),
  internalNotes: optionalText(4000),
  paymentInstructions: optionalText(2000),
  terms: optionalText(4000),
  taxEnabled: z.boolean(),
  taxRate: z.string().trim().max(10),
  discountType: z.enum(["NONE", "AMOUNT", "PERCENT"]),
  discountValue: z.string().trim().max(20),
  items: z
    .array(
      z.object({
        id: z.string().uuid(),
        kind: z.enum(["MATERIAL", "LABOR", "EQUIPMENT", "OTHER"]),
        material: z.string().trim().max(200),
        description: optionalText(1000),
        quantity: z.string().trim().max(20),
        unit: z.string().trim().min(1, "Every line needs a unit.").max(30),
        unitPrice: z.string().trim().max(20),
        taxable: z.boolean(),
        catalogItemId: z.string().uuid().nullable().optional(),
      }),
    )
    .max(500, "An invoice can have at most 500 lines."),
});

export type DraftInput = z.input<typeof draftSchema>;

type ItemValues = {
  kind: LineKind;
  material: string;
  description: string | null;
  quantity: string;
  unit: string;
  unitPrice: string;
  taxable: boolean;
};

/** Recomputes every total on the server from the raw quantities and prices. */
function computeTotals(
  items: ItemValues[],
  opts: { taxEnabled: boolean; taxRate: string; discountType: "NONE" | "AMOUNT" | "PERCENT"; discountValue: string },
  paidCents: bigint,
) {
  try {
    return calculateInvoice({
      lines: items.map((i) => ({ kind: i.kind, quantity: i.quantity, unitPrice: i.unitPrice, taxable: i.taxable })),
      taxEnabled: opts.taxEnabled,
      taxRate: opts.taxRate || "0",
      discountType: opts.discountType,
      discountValue: opts.discountValue || "0",
      amountPaidCents: paidCents,
    });
  } catch (e) {
    if (e instanceof MoneyInputError) throw new InvoiceError(e.message);
    throw e;
  }
}

function totalsData(t: ReturnType<typeof computeTotals>) {
  return {
    materialsSubtotal: centsToDecimalString(t.materials),
    laborSubtotal: centsToDecimalString(t.labor),
    equipmentSubtotal: centsToDecimalString(t.equipment),
    otherSubtotal: centsToDecimalString(t.other),
    subtotal: centsToDecimalString(t.subtotal),
    discount: centsToDecimalString(t.discount),
    taxableSubtotal: centsToDecimalString(t.taxableSubtotal),
    taxAmount: centsToDecimalString(t.tax),
    total: centsToDecimalString(t.total),
  };
}

/** Normalise a decimal string to the column's scale ("8.5" → "8.5000"). */
function scaled(value: string, places: number, label: string) {
  const n = parseScaled(value || "0", places, label).toString().padStart(places + 1, "0");
  return `${n.slice(0, -places)}.${n.slice(-places)}`;
}

/** Saves a draft: fields, line items and server-computed totals, in one transaction. */
export async function saveDraft(invoiceId: string, raw: unknown, userId: string) {
  const parsed = draftSchema.safeParse(raw);
  if (!parsed.success) throw new InvoiceError(parsed.error.issues[0]?.message ?? "Check the invoice details.");
  const input = parsed.data;

  for (const [i, item] of input.items.entries()) {
    if (!item.material) throw new InvoiceError(`Line ${i + 1}: enter the material or item name.`);
    try {
      if (parseScaled(item.quantity, QTY_PLACES, `Line ${i + 1} quantity`) <= BigInt(0)) {
        throw new InvoiceError(`Line ${i + 1}: quantity must be more than 0.`);
      }
      parseScaled(item.unitPrice, PRICE_PLACES, `Line ${i + 1} unit price`);
    } catch (e) {
      if (e instanceof MoneyInputError) throw new InvoiceError(e.message);
      throw e;
    }
  }

  const totals = computeTotals(input.items, input, BigInt(0));

  return prisma.$transaction(async (tx) => {
    const current = await tx.invoice.findUnique({
      where: { id: invoiceId },
      select: { status: true, items: { select: { id: true } } },
    });
    if (!current) throw new InvoiceError("Invoice not found.");
    if (current.status !== "DRAFT") throw new InvoiceError("This invoice has been issued and can no longer be edited. Create a revision instead.");

    const client = await tx.client.findUnique({ where: { id: input.clientId }, select: { id: true } });
    if (!client) throw new InvoiceError("Choose a customer.");
    if (input.branchId) {
      const branch = await tx.companyBranch.findUnique({ where: { id: input.branchId }, select: { id: true } });
      if (!branch) throw new InvoiceError("Choose a branch.");
    }

    // Line ids come from the browser; ids that belong to another invoice are rejected.
    const own = new Set(current.items.map((i) => i.id));
    const incoming = new Set(input.items.map((i) => i.id));
    const foreign = await tx.invoiceLineItem.findMany({
      where: { id: { in: [...incoming].filter((id) => !own.has(id)) } },
      select: { id: true },
    });
    if (foreign.length) throw new InvoiceError("Invalid line item.");

    await tx.invoiceLineItem.deleteMany({ where: { invoiceId, id: { notIn: [...incoming] } } });
    for (const [position, item] of input.items.entries()) {
      const data = {
        position,
        kind: item.kind,
        material: item.material,
        description: item.description,
        quantity: scaled(item.quantity, QTY_PLACES, "Quantity"),
        unit: item.unit,
        unitPrice: scaled(item.unitPrice, PRICE_PLACES, "Unit price"),
        lineTotal: centsToDecimalString(totals.lineTotals[position]),
        taxable: item.taxable,
        catalogItemId: item.catalogItemId ?? null,
      };
      if (own.has(item.id)) {
        await tx.invoiceLineItem.update({ where: { id: item.id }, data });
      } else {
        await tx.invoiceLineItem.create({ data: { id: item.id, invoiceId, ...data } });
      }
    }

    return tx.invoice.update({
      where: { id: invoiceId },
      data: {
        clientId: input.clientId,
        branchId: input.branchId,
        invoiceDate: input.invoiceDate,
        dueDate: input.dueDate,
        projectName: input.projectName,
        jobAddress: input.jobAddress,
        poNumber: input.poNumber,
        notes: input.notes,
        internalNotes: input.internalNotes,
        paymentInstructions: input.paymentInstructions,
        terms: input.terms,
        taxEnabled: input.taxEnabled,
        taxRate: scaled(input.taxRate || "0", 3, "Tax rate"),
        discountType: input.discountType,
        discountValue: scaled(input.discountValue || "0", PRICE_PLACES, "Discount"),
        ...totalsData(totals),
        // Kept in the older {description, quantity, unitPrice} shape for the
        // client portal and REST API, which read this column.
        lineItems: input.items.map((i) => ({
          description: i.description ? `${i.material} — ${i.description}` : i.material,
          quantity: Number(i.quantity),
          unitPrice: Number(i.unitPrice),
        })),
        updatedById: userId,
      },
    });
  });
}

// ---------------------------------------------------------------- snapshot

export type InvoiceSnapshot = {
  version: 1;
  number: string;
  invoiceDate: string;
  dueDate: string | null;
  branch: {
    name: string;
    companyName: string;
    address: string;
    phone: string | null;
    email: string | null;
    licenseInfo: string | null;
    otherInfo: string | null;
    logoPath: string | null;
  } | null;
  customer: {
    customerType: "INDIVIDUAL" | "BUSINESS";
    companyName: string | null;
    contactName: string;
    email: string | null;
    phone: string | null;
    billingAddress: string | null;
  };
  projectName: string | null;
  jobAddress: string | null;
  poNumber: string | null;
  notes: string | null;
  paymentInstructions: string | null;
  terms: string | null;
  taxEnabled: boolean;
  taxRate: string;
  discountType: "NONE" | "AMOUNT" | "PERCENT";
  discountValue: string;
  items: {
    kind: LineKind;
    material: string;
    description: string | null;
    quantity: string;
    unit: string;
    unitPrice: string;
    lineTotal: string;
    taxable: boolean;
  }[];
  totals: {
    materials: string;
    labor: string;
    equipment: string;
    other: string;
    subtotal: string;
    discount: string;
    taxableSubtotal: string;
    tax: string;
    total: string;
  };
  /** Only photos marked "show on invoice" at the moment of issue. */
  photos: { id: string; storagePath: string; caption: string | null; width: number | null; height: number | null }[];
};

const fullInclude = {
  client: true,
  branch: true,
  items: { orderBy: { position: "asc" } },
  attachments: { orderBy: [{ position: "asc" }, { createdAt: "asc" }] },
} satisfies Prisma.InvoiceInclude;

type FullInvoice = Prisma.InvoiceGetPayload<{ include: typeof fullInclude }>;

/** The customer-facing content of an invoice as it stands now (used for drafts and at issue). */
export function buildSnapshot(inv: FullInvoice): InvoiceSnapshot {
  const d = (x: Date | null) => (x ? x.toISOString().slice(0, 10) : null);
  return {
    version: 1,
    number: inv.number,
    invoiceDate: d(inv.invoiceDate)!,
    dueDate: d(inv.dueDate),
    branch: inv.branch
      ? {
          name: inv.branch.name,
          companyName: inv.branch.companyName,
          address: inv.branch.address,
          phone: inv.branch.phone,
          email: inv.branch.email,
          licenseInfo: inv.branch.licenseInfo,
          otherInfo: inv.branch.otherInfo,
          logoPath: inv.branch.logoPath,
        }
      : null,
    customer: {
      customerType: inv.client.customerType,
      companyName: inv.client.companyName,
      contactName: inv.client.contactName,
      email: inv.client.email,
      phone: inv.client.phone,
      billingAddress: inv.client.address,
    },
    projectName: inv.projectName,
    jobAddress: inv.jobAddress,
    poNumber: inv.poNumber,
    notes: inv.notes,
    paymentInstructions: inv.paymentInstructions,
    terms: inv.terms,
    taxEnabled: inv.taxEnabled,
    taxRate: inv.taxRate.toString(),
    discountType: inv.discountType,
    discountValue: inv.discountValue.toString(),
    items: inv.items.map((i) => ({
      kind: i.kind,
      material: i.material,
      description: i.description,
      quantity: i.quantity.toString(),
      unit: i.unit,
      unitPrice: i.unitPrice.toString(),
      lineTotal: i.lineTotal.toString(),
      taxable: i.taxable,
    })),
    totals: {
      materials: inv.materialsSubtotal.toString(),
      labor: inv.laborSubtotal.toString(),
      equipment: inv.equipmentSubtotal.toString(),
      other: inv.otherSubtotal.toString(),
      subtotal: inv.subtotal.toString(),
      discount: inv.discount.toString(),
      taxableSubtotal: inv.taxableSubtotal.toString(),
      tax: inv.taxAmount.toString(),
      total: inv.total.toString(),
    },
    photos: inv.attachments
      .filter((a) => a.showOnInvoice)
      .map((a) => ({ id: a.id, storagePath: a.storagePath, caption: a.caption, width: a.width, height: a.height })),
  };
}

export async function loadFullInvoice(id: string) {
  return prisma.invoice.findUnique({ where: { id }, include: fullInclude });
}

/** What the customer sees: the issued snapshot, or the live draft. */
export function customerView(inv: FullInvoice): InvoiceSnapshot {
  return inv.issuedSnapshot ? (inv.issuedSnapshot as unknown as InvoiceSnapshot) : buildSnapshot(inv);
}

// ---------------------------------------------------------------- issue

/** Finalises a draft: locks it, stores the issued copy, and marks it sent. */
export async function issueInvoice(invoiceId: string, userId: string) {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Invoice" WHERE "id" = ${invoiceId} FOR UPDATE`;
    const inv = await tx.invoice.findUnique({ where: { id: invoiceId }, include: fullInclude });
    if (!inv) throw new InvoiceError("Invoice not found.");
    if (inv.status !== "DRAFT") throw new InvoiceError("Only a draft can be finalised.");
    if (inv.items.length === 0) throw new InvoiceError("Add at least one material or charge before finalising.");
    if (!inv.branchId) throw new InvoiceError("Choose which branch is issuing this invoice.");

    const snapshot = buildSnapshot(inv);
    const updated = await tx.invoice.update({
      where: { id: invoiceId },
      data: {
        status: "SENT",
        issuedAt: new Date(),
        issuedSnapshot: snapshot as unknown as Prisma.InputJsonValue,
        updatedById: userId,
      },
    });
    await logEvent(tx, invoiceId, userId, "issued", { from: "DRAFT", to: "SENT", message: `Finalised as ${inv.number}` });

    if (inv.revisionOfId) {
      const original = await tx.invoice.findUnique({ where: { id: inv.revisionOfId } });
      if (original && original.status !== "VOID") {
        await tx.invoice.update({
          where: { id: original.id },
          data: { status: "VOID", voidedAt: new Date(), voidReason: `Replaced by revision ${inv.number}`, shareToken: null },
        });
        await logEvent(tx, original.id, userId, "voided", {
          from: original.status,
          to: "VOID",
          message: `Replaced by revision ${inv.number}`,
        });
      }
    }
    return updated;
  });
}

// ---------------------------------------------------------------- payments

export const paymentSchema = z.object({
  amount: z.string().trim().min(1, "Enter the amount."),
  paidAt: dateString,
  method: z.enum(["CASH", "CHECK", "BANK_TRANSFER", "CREDIT_CARD", "OTHER"]),
  reference: optionalText(100),
  notes: optionalText(1000),
});

async function recomputePaid(tx: Tx, invoiceId: string, userId: string, eventType: string, message: string) {
  const inv = await tx.invoice.findUniqueOrThrow({ where: { id: invoiceId } });
  const payments = await tx.payment.findMany({ where: { invoiceId, reversedAt: null } });
  const paid = payments.reduce((acc, p) => acc + toCents(p.amount.toString()), BigInt(0));
  const total = toCents(inv.total.toString());
  const status: InvoiceStatus = paid >= total && total > BigInt(0) ? "PAID" : paid > BigInt(0) ? "PARTIAL" : "SENT";
  await tx.invoice.update({
    where: { id: invoiceId },
    data: { amountPaid: centsToDecimalString(paid), status, updatedById: userId },
  });
  await logEvent(tx, invoiceId, userId, eventType, { from: inv.status, to: status, message });
  return { status, paid, total };
}

/** Records a payment the company received. Never marks anything paid on its own. */
export async function recordPayment(invoiceId: string, raw: unknown, userId: string) {
  const parsed = paymentSchema.safeParse(raw);
  if (!parsed.success) throw new InvoiceError(parsed.error.issues[0]?.message ?? "Check the payment details.");
  const input = parsed.data;
  let cents: bigint;
  try {
    cents = parseScaled(input.amount, 2, "Payment amount");
  } catch (e) {
    throw new InvoiceError(e instanceof Error ? e.message : "Enter a valid amount.");
  }
  if (cents <= BigInt(0)) throw new InvoiceError("The payment amount must be more than $0.00.");

  return prisma.$transaction(async (tx) => {
    // Row lock: two payments recorded at once are applied one after the other.
    await tx.$queryRaw`SELECT "id" FROM "Invoice" WHERE "id" = ${invoiceId} FOR UPDATE`;
    const inv = await tx.invoice.findUnique({ where: { id: invoiceId } });
    if (!inv) throw new InvoiceError("Invoice not found.");
    if (inv.status === "DRAFT") throw new InvoiceError("Finalise the invoice before recording payments.");
    if (inv.status === "VOID") throw new InvoiceError("This invoice is void.");
    const balance = toCents(inv.total.toString()) - toCents(inv.amountPaid.toString());
    if (cents > balance) {
      throw new InvoiceError(`That is more than the balance due (${formatCents(balance)}).`);
    }
    await tx.payment.create({
      data: {
        invoiceId,
        amount: centsToDecimalString(cents),
        method: input.method as PaymentMethod,
        paidAt: input.paidAt,
        reference: input.reference,
        notes: input.notes,
        recordedById: userId,
      },
    });
    return recomputePaid(tx, invoiceId, userId, "payment_recorded", `Payment of ${formatCents(cents)} recorded`);
  });
}

/** Undoes a payment entered by mistake. The record stays, marked as reversed. */
export async function reversePayment(paymentId: string, reason: string, userId: string) {
  const why = reason.trim();
  if (why.length < 3) throw new InvoiceError("Say why the payment is being reversed.");
  return prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({ where: { id: paymentId } });
    if (!payment) throw new InvoiceError("Payment not found.");
    await tx.$queryRaw`SELECT "id" FROM "Invoice" WHERE "id" = ${payment.invoiceId} FOR UPDATE`;
    if (payment.reversedAt) throw new InvoiceError("This payment was already reversed.");
    const inv = await tx.invoice.findUniqueOrThrow({ where: { id: payment.invoiceId } });
    if (inv.status === "VOID") throw new InvoiceError("This invoice is void.");
    await tx.payment.update({ where: { id: paymentId }, data: { reversedAt: new Date(), reversalReason: why } });
    await recomputePaid(tx, payment.invoiceId, userId, "payment_reversed", `Payment of ${formatCents(toCents(payment.amount.toString()))} reversed: ${why}`);
    return payment.invoiceId;
  });
}

// ---------------------------------------------------------------- void, duplicate, revise

export async function voidInvoice(invoiceId: string, reason: string, userId: string) {
  const why = reason.trim();
  if (why.length < 3) throw new InvoiceError("Enter a reason for voiding this invoice.");
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Invoice" WHERE "id" = ${invoiceId} FOR UPDATE`;
    const inv = await tx.invoice.findUnique({ where: { id: invoiceId } });
    if (!inv) throw new InvoiceError("Invoice not found.");
    if (inv.status === "VOID") throw new InvoiceError("This invoice is already void.");
    if (toCents(inv.amountPaid.toString()) > BigInt(0)) {
      throw new InvoiceError("This invoice has payments. Reverse them first, then void it.");
    }
    await tx.invoice.update({
      where: { id: invoiceId },
      data: { status: "VOID", voidedAt: new Date(), voidReason: why, shareToken: null, updatedById: userId },
    });
    await logEvent(tx, invoiceId, userId, "voided", { from: inv.status, to: "VOID", message: why });
  });
}

async function copyLines(tx: Tx, fromId: string, toId: string) {
  const items = await tx.invoiceLineItem.findMany({ where: { invoiceId: fromId }, orderBy: { position: "asc" } });
  for (const i of items) {
    await tx.invoiceLineItem.create({
      data: {
        id: randomUUID(),
        invoiceId: toId,
        position: i.position,
        kind: i.kind,
        material: i.material,
        description: i.description,
        quantity: i.quantity,
        unit: i.unit,
        unitPrice: i.unitPrice,
        lineTotal: i.lineTotal,
        taxable: i.taxable,
        catalogItemId: i.catalogItemId,
      },
    });
  }
}

function copyableFields(src: FullInvoice) {
  return {
    clientId: src.clientId,
    branchId: src.branchId,
    projectId: src.projectId,
    projectName: src.projectName,
    jobAddress: src.jobAddress,
    poNumber: src.poNumber,
    notes: src.notes,
    internalNotes: src.internalNotes,
    paymentInstructions: src.paymentInstructions,
    terms: src.terms,
    taxEnabled: src.taxEnabled,
    taxRate: src.taxRate,
    discountType: src.discountType,
    discountValue: src.discountValue,
    lineItems: src.lineItems ?? [],
    materialsSubtotal: src.materialsSubtotal,
    laborSubtotal: src.laborSubtotal,
    equipmentSubtotal: src.equipmentSubtotal,
    otherSubtotal: src.otherSubtotal,
    subtotal: src.subtotal,
    discount: src.discount,
    taxableSubtotal: src.taxableSubtotal,
    taxAmount: src.taxAmount,
    total: src.total,
  };
}

/** A new draft with the same customer, branch and lines, dated today. Photos are not copied. */
export async function duplicateInvoice(invoiceId: string, userId: string) {
  const [src, settings] = await Promise.all([loadFullInvoice(invoiceId), getSettings()]);
  if (!src) throw new InvoiceError("Invoice not found.");
  const today = companyToday();
  return prisma.$transaction(async (tx) => {
    const copy = await tx.invoice.create({
      data: {
        ...copyableFields(src),
        number: await takeInvoiceNumber(tx),
        status: "DRAFT",
        invoiceDate: today,
        dueDate: addDays(today, settings.defaultDueDays),
        createdById: userId,
        updatedById: userId,
      },
    });
    await copyLines(tx, src.id, copy.id);
    await logEvent(tx, copy.id, userId, "created", { to: "DRAFT", message: `Duplicated from ${src.number}` });
    return copy;
  });
}

/**
 * Changing an issued invoice: the original stays exactly as issued. A
 * revision is a new draft numbered <original>-R1, -R2…; when the revision
 * is finalised, the original is voided as "Replaced by …".
 */
export async function reviseInvoice(invoiceId: string, userId: string) {
  const src = await loadFullInvoice(invoiceId);
  if (!src) throw new InvoiceError("Invoice not found.");
  if (src.status === "DRAFT") throw new InvoiceError("Drafts can be edited directly.");
  if (src.status === "VOID") throw new InvoiceError("A void invoice cannot be revised.");
  if (toCents(src.amountPaid.toString()) > BigInt(0)) {
    throw new InvoiceError("This invoice has payments recorded. Record a separate invoice or credit for changes.");
  }
  const existingDraft = await prisma.invoice.findFirst({ where: { revisionOfId: invoiceId, status: "DRAFT" } });
  if (existingDraft) return existingDraft;

  return prisma.$transaction(async (tx) => {
    const count = await tx.invoice.count({ where: { revisionOfId: invoiceId } });
    let k = count + 1;
    let number = `${src.number}-R${k}`;
    while (await tx.invoice.findUnique({ where: { number }, select: { id: true } })) number = `${src.number}-R${++k}`;
    const rev = await tx.invoice.create({
      data: {
        ...copyableFields(src),
        number,
        status: "DRAFT",
        invoiceDate: src.invoiceDate,
        dueDate: src.dueDate,
        revisionOfId: src.id,
        createdById: userId,
        updatedById: userId,
      },
    });
    await copyLines(tx, src.id, rev.id);
    await logEvent(tx, rev.id, userId, "created", { to: "DRAFT", message: `Revision of ${src.number}` });
    await logEvent(tx, src.id, userId, "revision_started", { message: `Revision ${number} started` });
    return rev;
  });
}

export async function deleteDraft(invoiceId: string) {
  const inv = await prisma.invoice.findUnique({ where: { id: invoiceId }, include: { attachments: true } });
  if (!inv) throw new InvoiceError("Invoice not found.");
  if (inv.status !== "DRAFT") throw new InvoiceError("Only drafts can be deleted. Void an issued invoice instead.");
  await prisma.invoice.delete({ where: { id: invoiceId } });
  return inv.attachments.map((a) => a.storagePath);
}

// ---------------------------------------------------------------- sharing

/** A private link to this one invoice's customer copy. Revocable. */
export async function createShareLink(invoiceId: string, userId: string) {
  const inv = await prisma.invoice.findUnique({ where: { id: invoiceId } });
  if (!inv) throw new InvoiceError("Invoice not found.");
  if (inv.status === "DRAFT" || inv.status === "VOID") throw new InvoiceError("Only a finalised invoice can be shared.");
  if (inv.shareToken) return inv.shareToken;
  const token = randomBytes(24).toString("base64url");
  await prisma.$transaction(async (tx) => {
    await tx.invoice.update({ where: { id: invoiceId }, data: { shareToken: token } });
    await logEvent(tx, invoiceId, userId, "share_link_created");
  });
  return token;
}

export async function revokeShareLink(invoiceId: string, userId: string) {
  await prisma.$transaction(async (tx) => {
    await tx.invoice.update({ where: { id: invoiceId }, data: { shareToken: null } });
    await logEvent(tx, invoiceId, userId, "share_link_revoked");
  });
}

export async function recordEvent(invoiceId: string, userId: string | null, type: string, message?: string) {
  await prisma.$transaction((tx) => logEvent(tx, invoiceId, userId, type, { message }));
}

// ---------------------------------------------------------------- estimates

/** An approved estimate becomes a draft invoice; its lines are copied as "other" lines to review. */
export async function createDraftFromEstimate(estimateId: string, userId: string) {
  const estimate = await prisma.estimate.findUnique({ where: { id: estimateId } });
  if (!estimate) throw new InvoiceError("Estimate not found.");
  if (estimate.status !== "APPROVED") throw new InvoiceError("Only approved estimates can be converted to an invoice.");
  const branch = await prisma.companyBranch.findFirst({ where: { active: true }, orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }] });
  const draft = await createDraft({ clientId: estimate.clientId, branchId: branch?.id ?? null, userId });
  const legacy = Array.isArray(estimate.lineItems) ? (estimate.lineItems as { description?: string; quantity?: number; unitPrice?: number }[]) : [];
  const items = legacy
    .filter((l) => l && l.description)
    .map((l) => ({
      id: randomUUID(),
      kind: "OTHER" as const,
      material: String(l.description).slice(0, 200),
      description: null,
      quantity: String(l.quantity ?? 1),
      unit: "ea",
      unitPrice: String(l.unitPrice ?? 0),
      taxable: false,
    }));
  const linesTotal = estimateLinesTotal(legacy.filter((l) => l && l.description));
  const approved = Number(estimate.total);
  const differs = Math.abs(linesTotal - approved) >= 0.01 ? ` The approved estimate total was $${approved.toFixed(2)}, but its line items add up to $${linesTotal.toFixed(2)}: add margin, tax and discount before finalising.` : "";
  const d = (x: Date | null) => (x ? x.toISOString().slice(0, 10) : null);
  try {
    await saveDraft(
      draft.id,
      {
        clientId: draft.clientId,
        branchId: draft.branchId,
        invoiceDate: d(draft.invoiceDate),
        dueDate: d(draft.dueDate),
        projectName: null,
        jobAddress: draft.jobAddress,
        poNumber: null,
        notes: estimate.notes ?? draft.notes,
        internalNotes: `Converted from an estimate. Review every line before finalising.${differs}`,
        paymentInstructions: draft.paymentInstructions,
        terms: draft.terms,
        taxEnabled: false,
        taxRate: draft.taxRate.toString(),
        discountType: "NONE",
        discountValue: "0",
        items,
      },
      userId,
    );
  } catch {
    // Lines that don't parse are left for the user to enter; the draft still exists.
  }
  await prisma.$transaction(async (tx) => {
    await tx.invoice.update({ where: { id: draft.id }, data: { estimateId: estimate.id, projectId: estimate.projectId } });
    await tx.estimate.update({ where: { id: estimate.id }, data: { status: "CONVERTED" } });
  });
  return draft;
}
