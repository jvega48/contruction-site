// @vitest-environment node
import { writeFileSync } from "node:fs";
import { renderToBuffer } from "@react-pdf/renderer";
import { expect, it } from "vitest";
import { EstimateDocument } from "./estimate-document";

it("renders the estimate PDF with the embedded logo", async () => {
  const pdf = await renderToBuffer(
    <EstimateDocument estimate={{ number: "EST-TEST", status: "DRAFT", clientName: "Sample Client", clientCompany: null, projectName: null, lineItems: [{ description: "Sample", quantity: 1, unitPrice: 100 }], laborCost: 0, materialCost: 0, equipmentCost: 0, marginPct: 0, taxRate: 0, discount: 0, total: 100, notes: null }} />,
  );
  if (process.env.PDF_OUT) writeFileSync(process.env.PDF_OUT, pdf);
  expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
  expect(pdf.includes("/Subtype /Image")).toBe(true);
}, 30000);
