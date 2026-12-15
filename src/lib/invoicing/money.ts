/**
 * Exact invoice arithmetic. Amounts are parsed from decimal strings into
 * scaled BigInts, so there is no floating-point rounding anywhere:
 *   quantity   → thousandths (3 decimals)
 *   unit price → ten-thousandths of a dollar (4 decimals)
 *   rates      → thousandths of a percent (3 decimals)
 *   money      → whole cents
 * Rounding is half-up (away from zero for the non-negative values used here).
 *
 * Shared by the browser (live totals) and the server (authoritative totals).
 */

export type LineKind = "MATERIAL" | "LABOR" | "EQUIPMENT" | "OTHER";
export type DiscountKind = "NONE" | "AMOUNT" | "PERCENT";

export class MoneyInputError extends Error {}

const DECIMAL = /^\d+(\.\d+)?$/;

/** Parse a non-negative decimal string into an integer scaled by 10^places. */
export function parseScaled(input: string | number, places: number, label: string): bigint {
  const raw = String(input ?? "").trim().replace(/,/g, "").replace(/^\$/, "");
  if (raw === "") return BigInt(0);
  if (!DECIMAL.test(raw)) throw new MoneyInputError(`${label} must be a number, like 12 or 12.50.`);
  const [whole, frac = ""] = raw.split(".");
  if (frac.length > places) {
    throw new MoneyInputError(`${label} can have at most ${places} decimal place${places === 1 ? "" : "s"}.`);
  }
  return BigInt(whole + frac.padEnd(places, "0"));
}

/** a / b rounded half-up, for non-negative a and positive b. */
function divRound(a: bigint, b: bigint): bigint {
  return (a * BigInt(2) + b) / (b * BigInt(2));
}

export const QTY_PLACES = 3;
export const PRICE_PLACES = 4;
export const RATE_PLACES = 3;

/** Line total in cents = quantity × unit price, rounded to the cent. */
export function lineTotalCents(quantity: string | number, unitPrice: string | number): bigint {
  const q = parseScaled(quantity, QTY_PLACES, "Quantity"); // ×1e3
  const p = parseScaled(unitPrice, PRICE_PLACES, "Unit price"); // ×1e4
  // q*p is dollars ×1e7; cents are dollars ×1e2, so divide by 1e5.
  return divRound(q * p, BigInt(100000));
}

export type CalcLine = {
  kind: LineKind;
  quantity: string | number;
  unitPrice: string | number;
  taxable: boolean;
};

export type CalcInput = {
  lines: CalcLine[];
  taxEnabled: boolean;
  taxRate: string | number; // percent
  discountType: DiscountKind;
  discountValue: string | number; // dollars, or percent when PERCENT
  amountPaidCents?: bigint;
};

export type CalcResult = {
  lineTotals: bigint[];
  materials: bigint;
  labor: bigint;
  equipment: bigint;
  other: bigint;
  subtotal: bigint;
  discount: bigint;
  taxableSubtotal: bigint; // taxable lines after their share of the discount
  tax: bigint;
  total: bigint;
  paid: bigint;
  balance: bigint;
};

/**
 * Subtotal = sum of line totals.
 * Discount = fixed amount, or a percent of the subtotal (never more than the subtotal).
 * The discount is shared across lines in proportion to their value, so the
 * taxable base is the taxable lines minus their share of the discount.
 * Tax = taxable base × rate (only when tax is turned on for the invoice).
 * Total = subtotal − discount + tax.  Balance = total − payments.
 */
export function calculateInvoice(input: CalcInput): CalcResult {
  const lineTotals = input.lines.map((l) => lineTotalCents(l.quantity, l.unitPrice));
  const sumKind = (kind: LineKind) =>
    input.lines.reduce((acc, l, i) => (l.kind === kind ? acc + lineTotals[i] : acc), BigInt(0));
  const materials = sumKind("MATERIAL");
  const labor = sumKind("LABOR");
  const equipment = sumKind("EQUIPMENT");
  const other = sumKind("OTHER");
  const subtotal = materials + labor + equipment + other;

  let discount = BigInt(0);
  if (input.discountType === "AMOUNT") {
    discount = parseScaled(input.discountValue, 2, "Discount"); // cents
  } else if (input.discountType === "PERCENT") {
    const pct = parseScaled(input.discountValue, RATE_PLACES, "Discount percent"); // ×1e3
    if (pct > BigInt(100000)) throw new MoneyInputError("Discount percent cannot be more than 100.");
    discount = divRound(subtotal * pct, BigInt(100000));
  }
  if (discount > subtotal) discount = subtotal;

  const taxableLines = input.lines.reduce(
    (acc, l, i) => (l.taxable ? acc + lineTotals[i] : acc),
    BigInt(0),
  );
  let tax = BigInt(0);
  let taxableSubtotal = BigInt(0);
  if (input.taxEnabled) {
    const rate = parseScaled(input.taxRate, RATE_PLACES, "Tax rate"); // ×1e3 percent
    if (rate > BigInt(100000)) throw new MoneyInputError("Tax rate cannot be more than 100%.");
    const discountShare = subtotal > BigInt(0) ? divRound(discount * taxableLines, subtotal) : BigInt(0);
    taxableSubtotal = taxableLines - discountShare;
    tax = divRound(taxableSubtotal * rate, BigInt(100000));
  }

  const total = subtotal - discount + tax;
  const paid = input.amountPaidCents ?? BigInt(0);
  return {
    lineTotals,
    materials,
    labor,
    equipment,
    other,
    subtotal,
    discount,
    taxableSubtotal,
    tax,
    total,
    paid,
    balance: total - paid,
  };
}

/** Cents → "1234.56" (for Prisma Decimal columns). */
export function centsToDecimalString(cents: bigint): string {
  const neg = cents < BigInt(0);
  const abs = neg ? -cents : cents;
  const s = abs.toString().padStart(3, "0");
  return `${neg ? "-" : ""}${s.slice(0, -2)}.${s.slice(-2)}`;
}

/** A Decimal/number/string amount in dollars → cents (exact for values with ≤2 decimals). */
export function toCents(value: string | number | { toString(): string }): bigint {
  const raw = String(value).trim();
  const neg = raw.startsWith("-");
  const cents = parseScaled(neg ? raw.slice(1) : raw, 2, "Amount");
  return neg ? -cents : cents;
}

/** Cents → "$1,234.56". */
export function formatCents(cents: bigint): string {
  const neg = cents < BigInt(0);
  const abs = neg ? -cents : cents;
  const dollars = abs / BigInt(100);
  const rem = (abs % BigInt(100)).toString().padStart(2, "0");
  const grouped = dollars.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${neg ? "-" : ""}$${grouped}.${rem}`;
}

/** Unit price for display: at least 2 decimals, up to 4 when needed ("$0.045" → "$0.045"). */
export function formatUnitPrice(value: string | number | { toString(): string }): string {
  const scaled = parseScaled(String(value), PRICE_PLACES, "Unit price");
  const whole = (scaled / BigInt(10000)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  let frac = (scaled % BigInt(10000)).toString().padStart(4, "0").replace(/0+$/, "");
  if (frac.length < 2) frac = frac.padEnd(2, "0");
  return `$${whole}.${frac}`;
}

/** Quantity for display without trailing zeros: "12.500" → "12.5". */
export function formatQuantity(value: string | number | { toString(): string }): string {
  const scaled = parseScaled(String(value), QTY_PLACES, "Quantity");
  const whole = (scaled / BigInt(1000)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const frac = (scaled % BigInt(1000)).toString().padStart(3, "0").replace(/0+$/, "");
  return frac ? `${whole}.${frac}` : whole;
}
