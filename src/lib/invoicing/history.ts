import type { Prisma } from "@/generated/prisma/client";

/**
 * Invoice History: search, filters and sorting over every invoice ever
 * created (drafts, finalised, paid, void, revisions). Pure functions so the
 * rules are unit-tested; the page only runs the query.
 */

export const HISTORY_STATUSES = ["DRAFT", "SENT", "PARTIAL", "PAID", "OVERDUE", "VOID", "REVISION"] as const;
export const HISTORY_STATUS_LABEL: Record<(typeof HISTORY_STATUSES)[number], string> = {
  DRAFT: "Draft",
  SENT: "Sent (not yet due)",
  PARTIAL: "Partially paid (not overdue)",
  PAID: "Paid",
  OVERDUE: "Overdue",
  VOID: "Void",
  REVISION: "Revised or a revision",
};

export const PAYMENT_FILTERS = ["unpaid", "partial", "paid"] as const;
export const PAYMENT_FILTER_LABEL: Record<(typeof PAYMENT_FILTERS)[number], string> = {
  unpaid: "Unpaid (nothing received)",
  partial: "Part paid",
  paid: "Paid in full",
};

export const HISTORY_SORTS = ["date", "number", "customer", "due", "amount"] as const;
export const HISTORY_SORT_LABEL: Record<(typeof HISTORY_SORTS)[number], string> = {
  date: "Invoice date",
  number: "Invoice number",
  customer: "Customer",
  due: "Due date",
  amount: "Amount",
};

export const HISTORY_PAGE_SIZE = 25;

export type HistoryFilters = {
  q: string;
  status: (typeof HISTORY_STATUSES)[number] | null;
  pay: (typeof PAYMENT_FILTERS)[number] | null;
  dateField: "invoice" | "due";
  from: string | null; // YYYY-MM-DD
  to: string | null;
  min: string | null; // dollars, normalised "1234.50"
  max: string | null;
  customer: string | null; // client id
  project: string | null; // project id
  sort: (typeof HISTORY_SORTS)[number];
  dir: "asc" | "desc";
  page: number;
};

type Raw = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const isUuid = (v: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const isYmd = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T12:00:00Z`));

/** "$1,234.5" → "1234.50"; anything else → null. */
export function parseMoney(v: string): string | null {
  const s = v.trim().replace(/^\$/, "").replace(/,/g, "");
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(s)) return null;
  const [d, c = ""] = s.split(".");
  return `${BigInt(d).toString()}.${c.padEnd(2, "0")}`;
}

function pick<T extends readonly string[]>(list: T, v: string): T[number] | null {
  return (list as readonly string[]).includes(v) ? (v as T[number]) : null;
}

export function parseHistoryParams(raw: Raw): HistoryFilters {
  const from = one(raw.from).trim();
  const to = one(raw.to).trim();
  const page = Number.parseInt(one(raw.page), 10);
  return {
    q: one(raw.q).trim().slice(0, 100),
    status: pick(HISTORY_STATUSES, one(raw.status).toUpperCase()),
    pay: pick(PAYMENT_FILTERS, one(raw.pay).toLowerCase()),
    dateField: one(raw.dateField) === "due" ? "due" : "invoice",
    from: isYmd(from) ? from : null,
    to: isYmd(to) ? to : null,
    min: parseMoney(one(raw.min)),
    max: parseMoney(one(raw.max)),
    customer: isUuid(one(raw.customer)) ? one(raw.customer) : null,
    project: isUuid(one(raw.project)) ? one(raw.project) : null,
    sort: pick(HISTORY_SORTS, one(raw.sort)) ?? "date",
    dir: one(raw.dir) === "asc" ? "asc" : "desc",
    page: Number.isFinite(page) && page > 0 ? Math.min(page, 100_000) : 1,
  };
}

const ymdStart = (v: string) => new Date(`${v}T00:00:00Z`);
const ymdEnd = (v: string) => new Date(`${v}T23:59:59.999Z`);

/** Builds the Prisma filter. `today` is the company's calendar day (12:00 UTC). */
export function buildHistoryWhere(f: HistoryFilters, today: Date): Prisma.InvoiceWhereInput {
  const and: Prisma.InvoiceWhereInput[] = [];

  if (f.q) {
    const or: Prisma.InvoiceWhereInput[] = [
      { number: { contains: f.q, mode: "insensitive" } },
      { client: { contactName: { contains: f.q, mode: "insensitive" } } },
      { client: { companyName: { contains: f.q, mode: "insensitive" } } },
      { client: { email: { contains: f.q, mode: "insensitive" } } },
      { projectName: { contains: f.q, mode: "insensitive" } },
      { poNumber: { contains: f.q, mode: "insensitive" } },
      { project: { name: { contains: f.q, mode: "insensitive" } } },
      { project: { reference: { contains: f.q, mode: "insensitive" } } },
    ];
    const amount = parseMoney(f.q);
    if (amount) or.push({ total: { equals: amount } });
    and.push({ OR: or });
  }

  const overdue: Prisma.InvoiceWhereInput = {
    OR: [{ status: "OVERDUE" }, { status: { in: ["SENT", "PARTIAL"] }, dueDate: { lt: today } }],
  };
  const notOverdue: Prisma.InvoiceWhereInput = { OR: [{ dueDate: null }, { dueDate: { gte: today } }] };
  switch (f.status) {
    case "DRAFT":
    case "PAID":
    case "VOID":
      and.push({ status: f.status });
      break;
    case "SENT":
    case "PARTIAL":
      and.push({ status: f.status }, notOverdue);
      break;
    case "OVERDUE":
      and.push(overdue);
      break;
    case "REVISION":
      and.push({ OR: [{ revisionOfId: { not: null } }, { revisions: { some: {} } }] });
      break;
  }

  const finalised: Prisma.InvoiceWhereInput = { status: { notIn: ["DRAFT", "VOID"] } };
  switch (f.pay) {
    case "unpaid":
      and.push(finalised, { amountPaid: { equals: 0 } });
      break;
    case "partial":
      and.push(finalised, { amountPaid: { gt: 0 } }, { status: { not: "PAID" } });
      break;
    case "paid":
      and.push({ status: "PAID" });
      break;
  }

  if (f.from || f.to) {
    const range = { ...(f.from ? { gte: ymdStart(f.from) } : {}), ...(f.to ? { lte: ymdEnd(f.to) } : {}) };
    and.push(f.dateField === "due" ? { dueDate: range } : { invoiceDate: range });
  }
  if (f.min || f.max) {
    and.push({ total: { ...(f.min ? { gte: f.min } : {}), ...(f.max ? { lte: f.max } : {}) } });
  }
  if (f.customer) and.push({ clientId: f.customer });
  if (f.project) and.push({ projectId: f.project });

  return and.length ? { AND: and } : {};
}

export function buildHistoryOrder(f: HistoryFilters): Prisma.InvoiceOrderByWithRelationInput[] {
  const d = f.dir;
  switch (f.sort) {
    case "number":
      return [{ number: d }];
    case "customer":
      return [{ client: { contactName: d } }, { invoiceDate: "desc" }, { number: "desc" }];
    case "due":
      return [{ dueDate: { sort: d, nulls: "last" } }, { number: "desc" }];
    case "amount":
      return [{ total: d }, { number: "desc" }];
    default:
      return [{ invoiceDate: d }, { createdAt: d }];
  }
}

/** Query string for links, dropping defaults so URLs stay short. */
export function historyQuery(f: HistoryFilters, over: Partial<HistoryFilters> = {}): string {
  const m = { ...f, page: 1, ...over };
  const p = new URLSearchParams();
  if (m.q) p.set("q", m.q);
  if (m.status) p.set("status", m.status);
  if (m.pay) p.set("pay", m.pay);
  if (m.dateField === "due") p.set("dateField", "due");
  if (m.from) p.set("from", m.from);
  if (m.to) p.set("to", m.to);
  if (m.min) p.set("min", m.min);
  if (m.max) p.set("max", m.max);
  if (m.customer) p.set("customer", m.customer);
  if (m.project) p.set("project", m.project);
  if (m.sort !== "date") p.set("sort", m.sort);
  if (m.dir !== "desc") p.set("dir", m.dir);
  if (m.page > 1) p.set("page", String(m.page));
  const s = p.toString();
  return s ? `?${s}` : "";
}

export function isFiltered(f: HistoryFilters) {
  return Boolean(f.q || f.status || f.pay || f.from || f.to || f.min || f.max || f.customer || f.project);
}
