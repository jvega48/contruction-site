import { describe, expect, it } from "vitest";
import { computeEstimateTotal } from "./estimate-math";

describe("computeEstimateTotal", () => {
  it("sums labor, material, and equipment costs with no adjustments", () => {
    const total = computeEstimateTotal({
      laborCost: 1000,
      materialCost: 500,
      equipmentCost: 200,
      taxRate: 0,
      discount: 0,
      marginPct: 0,
    });
    expect(total).toBe(1700);
  });

  it("applies margin before tax", () => {
    const total = computeEstimateTotal({
      laborCost: 1000,
      materialCost: 0,
      equipmentCost: 0,
      taxRate: 0,
      discount: 0,
      marginPct: 10,
    });
    expect(total).toBe(1100);
  });

  it("applies tax on top of the margin-adjusted subtotal", () => {
    const total = computeEstimateTotal({
      laborCost: 1000,
      materialCost: 0,
      equipmentCost: 0,
      taxRate: 10,
      discount: 0,
      marginPct: 0,
    });
    expect(total).toBe(1100);
  });

  it("subtracts the discount last", () => {
    const total = computeEstimateTotal({
      laborCost: 1000,
      materialCost: 0,
      equipmentCost: 0,
      taxRate: 0,
      discount: 200,
      marginPct: 0,
    });
    expect(total).toBe(800);
  });

  it("never returns a negative total", () => {
    const total = computeEstimateTotal({
      laborCost: 100,
      materialCost: 0,
      equipmentCost: 0,
      taxRate: 0,
      discount: 500,
      marginPct: 0,
    });
    expect(total).toBe(0);
  });
});
