import { describe, expect, it } from "vitest";
import { buildHistoryOrder, buildHistoryWhere, historyQuery, parseHistoryParams, parseMoney } from "./history";

const today = new Date("2026-12-16T12:00:00Z");
const CUSTOMER = "11111111-1111-4111-8111-111111111111";
const PROJECT = "22222222-2222-4222-8222-222222222222";

describe("invoice history parameters", () => {
  it("defaults to everything, newest first", () => {
    const f = parseHistoryParams({});
    expect(f).toMatchObject({ q: "", status: null, pay: null, sort: "date", dir: "desc", page: 1 });
    expect(buildHistoryWhere(f, today)).toEqual({});
  });

  it("rejects junk values instead of passing them to the database", () => {
    const f = parseHistoryParams({ status: "HACKED", pay: "x", from: "2026-13-45", customer: "not-a-uuid", sort: "drop", page: "-3", min: "abc" });
    expect(f).toMatchObject({ status: null, pay: null, from: null, customer: null, sort: "date", page: 1, min: null });
  });

  it("normalises money", () => {
    expect(parseMoney("$1,234.5")).toBe("1234.50");
    expect(parseMoney("398")).toBe("398.00");
    expect(parseMoney("12.345")).toBeNull();
    expect(parseMoney("INV-1001")).toBeNull();
  });

  it("searches number, customer name and email, project and PO, and exact amount", () => {
    const where = buildHistoryWhere(parseHistoryParams({ q: "$398.00" }), today);
    const or = (where.AND as { OR: object[] }[])[0].OR;
    expect(or).toContainEqual({ number: { contains: "$398.00", mode: "insensitive" } });
    expect(or).toContainEqual({ client: { email: { contains: "$398.00", mode: "insensitive" } } });
    expect(or).toContainEqual({ project: { name: { contains: "$398.00", mode: "insensitive" } } });
    expect(or).toContainEqual({ total: { equals: "398.00" } });
  });

  it("treats overdue as derived from the due date", () => {
    const where = buildHistoryWhere(parseHistoryParams({ status: "overdue" }), today);
    expect(where).toEqual({
      AND: [{ OR: [{ status: "OVERDUE" }, { status: { in: ["SENT", "PARTIAL"] }, dueDate: { lt: today } }] }],
    });
    const sent = buildHistoryWhere(parseHistoryParams({ status: "SENT" }), today);
    expect(sent.AND).toContainEqual({ OR: [{ dueDate: null }, { dueDate: { gte: today } }] });
  });

  it("combines status, payment, date range, amount, customer and project", () => {
    const f = parseHistoryParams({
      status: "REVISION",
      pay: "partial",
      dateField: "due",
      from: "2026-01-01",
      to: "2026-12-31",
      min: "100",
      max: "2,000",
      customer: CUSTOMER,
      project: PROJECT,
    });
    const and = buildHistoryWhere(f, today).AND as object[];
    expect(and).toContainEqual({ OR: [{ revisionOfId: { not: null } }, { revisions: { some: {} } }] });
    expect(and).toContainEqual({ amountPaid: { gt: 0 } });
    expect(and).toContainEqual({ dueDate: { gte: new Date("2026-01-01T00:00:00Z"), lte: new Date("2026-12-31T23:59:59.999Z") } });
    expect(and).toContainEqual({ total: { gte: "100.00", lte: "2000.00" } });
    expect(and).toContainEqual({ clientId: CUSTOMER });
    expect(and).toContainEqual({ projectId: PROJECT });
  });

  it("sorts by each supported column", () => {
    expect(buildHistoryOrder(parseHistoryParams({ sort: "amount", dir: "asc" }))[0]).toEqual({ total: "asc" });
    expect(buildHistoryOrder(parseHistoryParams({ sort: "customer" }))[0]).toEqual({ client: { contactName: "desc" } });
    expect(buildHistoryOrder(parseHistoryParams({ sort: "due" }))[0]).toEqual({ dueDate: { sort: "desc", nulls: "last" } });
  });

  it("builds short links and resets the page when filters change", () => {
    const f = parseHistoryParams({ q: "Alpha", page: "3", sort: "number" });
    expect(historyQuery(f)).toBe("?q=Alpha&sort=number");
    expect(historyQuery(f, { page: 4 })).toBe("?q=Alpha&sort=number&page=4");
  });
});
