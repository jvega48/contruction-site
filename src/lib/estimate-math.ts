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
