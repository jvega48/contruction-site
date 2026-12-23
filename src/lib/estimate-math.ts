/** What the line items alone add up to: all that an invoice made from the estimate starts with. */
export function estimateLinesTotal(lines: { quantity?: number; unitPrice?: number }[]) {
  return Math.round(lines.reduce((n, l) => n + (Number(l.quantity ?? 1) || 0) * (Number(l.unitPrice ?? 0) || 0), 0) * 100) / 100;
}

export function computeEstimateTotal({
  laborCost,
  materialCost,
  equipmentCost,
  taxRate,
  discount,
  marginPct,
}: {
  laborCost: number;
  materialCost: number;
  equipmentCost: number;
  taxRate: number;
  discount: number;
  marginPct: number;
}) {
  const subtotal = laborCost + materialCost + equipmentCost;
  const withMargin = subtotal * (1 + marginPct / 100);
  const taxAmount = withMargin * (taxRate / 100);
  return Math.max(0, withMargin + taxAmount - discount);
}
