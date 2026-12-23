import { describe, expect, it } from "vitest";
import { computeEstimateTotal } from "./estimate-math";
import { toDraft } from "./estimate-ai";

const line = { description: "Tile", kind: "material" as const, quantity: 2, unitPrice: 10.5, priceFromImage: true };
const base = { usable: true, lineItems: [line], taxRatePct: null, discount: null, notes: " ok ", questions: [""] };

describe("toDraft", () => {
  it("adds up costs by kind so the total matches the lines", () => {
    const d = toDraft({ ...base, lineItems: [line, { ...line, kind: "labor", quantity: 3, unitPrice: 50, priceFromImage: false, description: "Install" }] });
    expect([d.laborCost, d.materialCost, d.equipmentCost]).toEqual([150, 21, 0]);
    expect(d.suggestedPrices).toEqual(["Install"]);
    expect(computeEstimateTotal({ ...d, taxRate: 0, discount: 0, marginPct: 0 })).toBe(171);
  });

  it("limits impossible values and drops empty lines", () => {
    const d = toDraft({ ...base, taxRatePct: 900, discount: -5, lineItems: [{ ...line, quantity: -1 }, { ...line, unitPrice: Number.NaN }, { ...line, description: " " }] });
    expect(d.lineItems).toEqual([
      { description: "Tile", quantity: 0, unitPrice: 10.5 },
      { description: "Tile", quantity: 2, unitPrice: 0 },
    ]);
    expect([d.materialCost, d.taxRate, d.discount, d.questions.length]).toEqual([0, 30, 0, 0]);
  });
});
