import { describe, expect, it } from "vitest";
import {
  calculateInvoice,
  centsToDecimalString,
  formatCents,
  formatQuantity,
  formatUnitPrice,
  lineTotalCents,
  MoneyInputError,
  toCents,
} from "./money";

const c = (n: number) => BigInt(n);

describe("lineTotalCents", () => {
  it("multiplies exactly, with no floating-point error", () => {
    expect(lineTotalCents("20", "8.50")).toBe(c(17000));
    expect(lineTotalCents("3", "0.1")).toBe(c(30)); // 0.1*3 is 0.30000000000000004 in floats
    expect(lineTotalCents("1.005", "1")).toBe(c(101)); // half-up
    expect(lineTotalCents("2.5", "0.045")).toBe(c(11)); // 0.1125 → 0.11
    expect(lineTotalCents("12.345", "99.9999")).toBe(c(123450)); // 1234.49876… → 1234.50
  });
  it("rejects bad input with a readable message", () => {
    expect(() => lineTotalCents("abc", "1")).toThrow(MoneyInputError);
    expect(() => lineTotalCents("1.2345", "1")).toThrow(/at most 3 decimal/);
    expect(() => lineTotalCents("1", "-5")).toThrow(MoneyInputError);
  });
  it("accepts $ and thousands separators", () => {
    expect(lineTotalCents("1,000", "$1,250.00")).toBe(c(125000000));
  });
});

describe("calculateInvoice", () => {
  const brief = [
    { kind: "MATERIAL" as const, quantity: "20", unitPrice: "8.50", taxable: false },
    { kind: "MATERIAL" as const, quantity: "12", unitPrice: "15.00", taxable: false },
    { kind: "MATERIAL" as const, quantity: "4", unitPrice: "12.00", taxable: false },
  ];

  it("matches the worked example: $170 + $180 + $48 = $398", () => {
    const r = calculateInvoice({ lines: brief, taxEnabled: false, taxRate: "0", discountType: "NONE", discountValue: "0" });
    expect(r.lineTotals).toEqual([c(17000), c(18000), c(4800)]);
    expect(r.subtotal).toBe(c(39800));
    expect(r.total).toBe(c(39800));
    expect(r.materials).toBe(c(39800));
  });

  it("taxes only lines marked taxable, after their share of the discount", () => {
    const r = calculateInvoice({
      lines: [
        { kind: "MATERIAL", quantity: "1", unitPrice: "100", taxable: true },
        { kind: "LABOR", quantity: "2", unitPrice: "50", taxable: false },
      ],
      taxEnabled: true,
      taxRate: "7.75",
      discountType: "AMOUNT",
      discountValue: "20",
      amountPaidCents: c(5000),
    });
    expect(r.subtotal).toBe(c(20000));
    expect(r.discount).toBe(c(2000));
    expect(r.taxableSubtotal).toBe(c(9000)); // 100 − 10 (half the discount)
    expect(r.tax).toBe(c(698)); // 90 × 7.75% = 6.975 → 6.98
    expect(r.total).toBe(c(18698));
    expect(r.balance).toBe(c(13698));
    expect(r.labor).toBe(c(10000));
  });

  it("ignores taxable flags when tax is off", () => {
    const r = calculateInvoice({
      lines: [{ kind: "MATERIAL", quantity: "1", unitPrice: "100", taxable: true }],
      taxEnabled: false,
      taxRate: "10",
      discountType: "NONE",
      discountValue: "0",
    });
    expect(r.tax).toBe(c(0));
    expect(r.total).toBe(c(10000));
  });

  it("supports percent discounts and caps discounts at the subtotal", () => {
    const pct = calculateInvoice({ lines: brief, taxEnabled: false, taxRate: "0", discountType: "PERCENT", discountValue: "10" });
    expect(pct.discount).toBe(c(3980));
    expect(pct.total).toBe(c(35820));
    const capped = calculateInvoice({ lines: brief, taxEnabled: false, taxRate: "0", discountType: "AMOUNT", discountValue: "1000" });
    expect(capped.discount).toBe(c(39800));
    expect(capped.total).toBe(c(0));
    expect(() =>
      calculateInvoice({ lines: brief, taxEnabled: false, taxRate: "0", discountType: "PERCENT", discountValue: "150" }),
    ).toThrow(/more than 100/);
  });

  it("splits subtotals by kind", () => {
    const r = calculateInvoice({
      lines: [
        { kind: "MATERIAL", quantity: "1", unitPrice: "1", taxable: false },
        { kind: "LABOR", quantity: "1", unitPrice: "2", taxable: false },
        { kind: "EQUIPMENT", quantity: "1", unitPrice: "3", taxable: false },
        { kind: "OTHER", quantity: "1", unitPrice: "4", taxable: false },
      ],
      taxEnabled: false,
      taxRate: "0",
      discountType: "NONE",
      discountValue: "0",
    });
    expect([r.materials, r.labor, r.equipment, r.other, r.subtotal]).toEqual([c(100), c(200), c(300), c(400), c(1000)]);
  });
});

describe("formatting", () => {
  it("formats money, prices and quantities", () => {
    expect(formatCents(c(123456789))).toBe("$1,234,567.89");
    expect(formatCents(c(5))).toBe("$0.05");
    expect(formatCents(c(-1500))).toBe("-$15.00");
    expect(centsToDecimalString(c(5))).toBe("0.05");
    expect(centsToDecimalString(c(39800))).toBe("398.00");
    expect(toCents("398.00")).toBe(c(39800));
    expect(toCents("-12.5")).toBe(c(-1250));
    expect(formatUnitPrice("0.045")).toBe("$0.045");
    expect(formatUnitPrice("8.5")).toBe("$8.50");
    expect(formatUnitPrice("1250")).toBe("$1,250.00");
    expect(formatQuantity("12.500")).toBe("12.5");
    expect(formatQuantity("20")).toBe("20");
  });
});
