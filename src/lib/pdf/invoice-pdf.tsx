import { Document, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { formatCents, formatQuantity, formatUnitPrice, toCents } from "@/lib/invoicing/money";
import type { InvoiceSnapshot } from "@/lib/invoicing/service";

/**
 * The customer-facing invoice. It is drawn only from an InvoiceSnapshot
 * (customer-facing data) plus the current payment state, so internal notes
 * and internal-only photos can never reach it.
 */
export type InvoicePdfProps = {
  invoice: InvoiceSnapshot;
  status: string; // DRAFT, SENT, PARTIAL, PAID, OVERDUE, VOID
  amountPaid: string; // dollars
  logo: { data: Buffer; format: "jpg" | "png" } | null;
  photos: { data: Buffer; format: "jpg" | "png"; caption: string | null; width: number | null; height: number | null }[];
};

const NAVY = "#0F172A";
const ORANGE = "#EA580C";
const MUTED = "#64748B";
const LINE = "#E2E8F0";
const SOFT = "#F8FAFC";

const s = StyleSheet.create({
  page: { paddingTop: 40, paddingBottom: 60, paddingHorizontal: 40, fontSize: 9.5, fontFamily: "Helvetica", color: NAVY, lineHeight: 1.35 },
  header: { flexDirection: "row", justifyContent: "space-between", marginBottom: 18 },
  brand: { flexDirection: "row", gap: 10, maxWidth: 320 },
  logo: { width: 64, height: 64, objectFit: "contain" },
  monogram: { width: 46, height: 46, backgroundColor: NAVY, borderRadius: 6, justifyContent: "center", alignItems: "center" },
  monogramText: { color: "#FFFFFF", fontFamily: "Helvetica-Bold", fontSize: 13 },
  company: { fontSize: 14, fontFamily: "Helvetica-Bold", marginBottom: 2 },
  muted: { color: MUTED },
  small: { fontSize: 8.5 },
  bold: { fontFamily: "Helvetica-Bold" },
  titleBlock: { alignItems: "flex-end" },
  title: { fontSize: 24, lineHeight: 1.1, fontFamily: "Helvetica-Bold", color: ORANGE, letterSpacing: 2, marginBottom: 4 },
  number: { fontSize: 11, lineHeight: 1.2, fontFamily: "Helvetica-Bold" },
  pill: { marginTop: 6, paddingVertical: 2, paddingHorizontal: 8, borderRadius: 8, fontSize: 8, fontFamily: "Helvetica-Bold", color: "#FFFFFF" },
  rule: { borderBottomWidth: 2, borderBottomColor: NAVY, marginBottom: 14 },
  infoRow: { flexDirection: "row", gap: 14, marginBottom: 16 },
  infoBox: { flex: 1 },
  label: { fontSize: 7.5, fontFamily: "Helvetica-Bold", color: MUTED, letterSpacing: 1, marginBottom: 3 },
  metaRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 2 },
  table: { borderWidth: 1, borderColor: LINE, borderRadius: 3 },
  th: { flexDirection: "row", backgroundColor: NAVY, color: "#FFFFFF", fontFamily: "Helvetica-Bold", fontSize: 8, paddingVertical: 5, paddingHorizontal: 6 },
  tr: { flexDirection: "row", paddingVertical: 5, paddingHorizontal: 6, borderTopWidth: 1, borderTopColor: LINE },
  cNo: { width: 18 },
  cItem: { flex: 1, paddingRight: 6 },
  cQty: { width: 48, textAlign: "right" },
  cUnit: { width: 46, paddingLeft: 6 },
  cPrice: { width: 64, textAlign: "right" },
  cTotal: { width: 70, textAlign: "right" },
  kind: { fontSize: 7, color: ORANGE, fontFamily: "Helvetica-Bold" },
  totals: { marginTop: 10, alignSelf: "flex-end", width: 240 },
  tRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 2 },
  tStrong: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 4, borderTopWidth: 1, borderTopColor: NAVY, marginTop: 3, fontFamily: "Helvetica-Bold" },
  due: { flexDirection: "row", justifyContent: "space-between", backgroundColor: NAVY, color: "#FFFFFF", padding: 7, marginTop: 4, borderRadius: 3, fontFamily: "Helvetica-Bold", fontSize: 11 },
  section: { marginTop: 14 },
  sectionText: { color: "#334155" },
  photoRow: { flexDirection: "row", gap: 12, marginTop: 4 },
  photoCard: { width: 256, borderWidth: 1, borderColor: LINE, borderRadius: 3, padding: 6, backgroundColor: SOFT },
  photoBox: { width: 244, height: 190, justifyContent: "center", alignItems: "center", backgroundColor: "#FFFFFF" },
  photo: { maxWidth: 244, maxHeight: 190, objectFit: "contain" },
  caption: { marginTop: 4, fontSize: 8.5, color: "#334155" },
  // Footer is anchored from the top (LETTER is 792pt tall): react-pdf drops
  // render-prop text that is anchored with "bottom" under this page style.
  footerLeft: { position: "absolute", top: 758, left: 40, fontSize: 7.5, color: MUTED },
  footerRight: { position: "absolute", top: 758, left: 300, right: 40, fontSize: 7.5, color: MUTED, textAlign: "right" },
  footerRule: { position: "absolute", top: 752, left: 40, right: 40, borderTopWidth: 1, borderTopColor: LINE },
  watermark: { position: "absolute", top: 330, left: 0, right: 0, textAlign: "center", fontSize: 110, fontFamily: "Helvetica-Bold", color: "#E2E8F0", transform: "rotate(-30deg)", opacity: 0.55 },
});

const KIND_LABEL: Record<string, string> = { LABOR: "LABOR", EQUIPMENT: "EQUIPMENT", OTHER: "OTHER CHARGE" };
const STATUS_COLOR: Record<string, string> = {
  DRAFT: "#64748B",
  SENT: "#2563EB",
  PARTIAL: "#D97706",
  PAID: "#16A34A",
  OVERDUE: "#DC2626",
  VOID: "#64748B",
};
const STATUS_LABEL: Record<string, string> = {
  DRAFT: "DRAFT",
  SENT: "DUE",
  PARTIAL: "PARTIALLY PAID",
  PAID: "PAID",
  OVERDUE: "OVERDUE",
  VOID: "VOID",
};

function fmtDate(iso: string | null) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function chunk<T>(list: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

function money(v: string) {
  return formatCents(toCents(v));
}

function trimZeros(v: string) {
  return v.includes(".") ? v.replace(/0+$/, "").replace(/\.$/, "") : v;
}

export function InvoicePdf({ invoice, status, amountPaid, logo, photos }: InvoicePdfProps) {
  const b = invoice.branch;
  const c = invoice.customer;
  const t = invoice.totals;
  const paid = toCents(amountPaid);
  const balance = toCents(t.total) - paid;
  const companyName = b?.companyName ?? "JLRR Construction";
  const billName = c.customerType === "BUSINESS" && c.companyName ? c.companyName : c.contactName;
  const attention = c.customerType === "BUSINESS" && c.companyName ? c.contactName : c.companyName;

  const subtotals = [
    ["Materials", t.materials],
    ["Labor", t.labor],
    ["Equipment", t.equipment],
    ["Other charges", t.other],
  ].filter(([, v]) => toCents(v) !== BigInt(0));

  return (
    <Document title={`Invoice ${invoice.number}`} author={companyName} subject={`Invoice ${invoice.number}`}>
      <Page size="LETTER" style={s.page}>
        {(status === "DRAFT" || status === "VOID") && (
          <Text style={s.watermark} fixed>
            {status}
          </Text>
        )}

        <View style={s.footerRule} fixed />
        <Text style={s.footerLeft} fixed>
          {companyName}
          {b?.phone ? `  |  ${b.phone}` : ""}
          {b?.email ? `  |  ${b.email}` : ""}
        </Text>
        <View style={s.footerRight} fixed>
          <Text
            style={{ textAlign: "right" }}
            render={({ pageNumber, totalPages }) => `Invoice ${invoice.number}  |  Page ${pageNumber} of ${totalPages}`}
          />
        </View>

        <View style={s.header}>
          <View style={s.brand}>
            {logo ? (
              // eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image has no alt
              <Image src={logo} style={s.logo} />
            ) : (
              <View style={s.monogram}>
                <Text style={s.monogramText}>JLRR</Text>
              </View>
            )}
            <View>
              <Text style={s.company}>{companyName}</Text>
              {b && b.name && b.name !== "Main office" && <Text style={[s.small, s.muted]}>{b.name}</Text>}
              {b?.address && <Text style={s.small}>{b.address}</Text>}
              {b?.phone && <Text style={s.small}>{b.phone}</Text>}
              {b?.email && <Text style={s.small}>{b.email}</Text>}
              {b?.licenseInfo && <Text style={s.small}>{b.licenseInfo}</Text>}
              {b?.otherInfo && <Text style={[s.small, s.muted]}>{b.otherInfo}</Text>}
            </View>
          </View>
          <View style={s.titleBlock}>
            <Text style={s.title}>INVOICE</Text>
            <Text style={s.number}>{invoice.number}</Text>
            <Text style={[s.pill, { backgroundColor: STATUS_COLOR[status] ?? NAVY }]}>{STATUS_LABEL[status] ?? status}</Text>
          </View>
        </View>
        <View style={s.rule} />

        <View style={s.infoRow}>
          <View style={s.infoBox}>
            <Text style={s.label}>BILL TO</Text>
            <Text style={s.bold}>{billName}</Text>
            {attention && <Text>{c.customerType === "BUSINESS" ? `Attn: ${attention}` : attention}</Text>}
            {c.billingAddress && <Text>{c.billingAddress}</Text>}
            {c.phone && <Text>{c.phone}</Text>}
            {c.email && <Text>{c.email}</Text>}
          </View>
          <View style={s.infoBox}>
            {(invoice.jobAddress || invoice.projectName) && (
              <>
                <Text style={s.label}>JOB SITE</Text>
                {invoice.projectName && <Text style={s.bold}>{invoice.projectName}</Text>}
                {invoice.jobAddress && <Text>{invoice.jobAddress}</Text>}
              </>
            )}
          </View>
          <View style={[s.infoBox, { maxWidth: 170 }]}>
            <Text style={s.label}>INVOICE DETAILS</Text>
            <View style={s.metaRow}>
              <Text style={s.muted}>Invoice #</Text>
              <Text style={s.bold}>{invoice.number}</Text>
            </View>
            <View style={s.metaRow}>
              <Text style={s.muted}>Invoice date</Text>
              <Text>{fmtDate(invoice.invoiceDate)}</Text>
            </View>
            {invoice.dueDate && (
              <View style={s.metaRow}>
                <Text style={s.muted}>Due date</Text>
                <Text style={s.bold}>{fmtDate(invoice.dueDate)}</Text>
              </View>
            )}
            {invoice.poNumber && (
              <View style={s.metaRow}>
                <Text style={s.muted}>PO / Ref.</Text>
                <Text>{invoice.poNumber}</Text>
              </View>
            )}
          </View>
        </View>

        <View style={s.table}>
          <View style={s.th} fixed>
            <Text style={s.cNo}>#</Text>
            <Text style={s.cItem}>ITEM / MATERIAL</Text>
            <Text style={s.cQty}>QTY</Text>
            <Text style={s.cUnit}>UNIT</Text>
            <Text style={s.cPrice}>UNIT PRICE</Text>
            <Text style={s.cTotal}>TOTAL</Text>
          </View>
          {invoice.items.map((item, i) => (
            <View key={i} style={[s.tr, i % 2 === 1 ? { backgroundColor: SOFT } : {}]} wrap={false}>
              <Text style={[s.cNo, s.muted]}>{i + 1}</Text>
              <View style={s.cItem}>
                {KIND_LABEL[item.kind] && <Text style={s.kind}>{KIND_LABEL[item.kind]}</Text>}
                <Text style={s.bold}>{item.material}</Text>
                {item.description && <Text style={[s.small, s.muted]}>{item.description}</Text>}
              </View>
              <Text style={s.cQty}>{formatQuantity(item.quantity)}</Text>
              <Text style={s.cUnit}>{item.unit}</Text>
              <Text style={s.cPrice}>{formatUnitPrice(item.unitPrice)}</Text>
              <Text style={[s.cTotal, s.bold]}>{money(item.lineTotal)}</Text>
            </View>
          ))}
        </View>

        <View style={s.totals} wrap={false}>
          {subtotals.length > 1 &&
            subtotals.map(([label, v]) => (
              <View key={label} style={s.tRow}>
                <Text style={s.muted}>{label}</Text>
                <Text>{money(v)}</Text>
              </View>
            ))}
          <View style={s.tRow}>
            <Text style={s.bold}>Subtotal</Text>
            <Text style={s.bold}>{money(t.subtotal)}</Text>
          </View>
          {toCents(t.discount) > BigInt(0) && (
            <View style={s.tRow}>
              <Text style={s.muted}>
                Discount{invoice.discountType === "PERCENT" ? ` (${trimZeros(invoice.discountValue)}%)` : ""}
              </Text>
              <Text>-{money(t.discount)}</Text>
            </View>
          )}
          {invoice.taxEnabled && (
            <View style={s.tRow}>
              <Text style={s.muted}>
                Tax {trimZeros(invoice.taxRate)}% on {money(t.taxableSubtotal)}
              </Text>
              <Text>{money(t.tax)}</Text>
            </View>
          )}
          <View style={s.tStrong}>
            <Text>Invoice total</Text>
            <Text>{money(t.total)}</Text>
          </View>
          {paid > BigInt(0) && (
            <View style={s.tRow}>
              <Text style={s.muted}>Payments received</Text>
              <Text>-{formatCents(paid)}</Text>
            </View>
          )}
          <View style={s.due}>
            <Text>{status === "VOID" ? "VOID" : "Balance due"}</Text>
            <Text>{status === "VOID" ? "$0.00" : formatCents(balance)}</Text>
          </View>
        </View>

        {invoice.notes && (
          <View style={s.section} wrap={false}>
            <Text style={s.label}>NOTES</Text>
            <Text style={s.sectionText}>{invoice.notes}</Text>
          </View>
        )}
        {invoice.paymentInstructions && (
          <View style={s.section} wrap={false}>
            <Text style={s.label}>PAYMENT INSTRUCTIONS</Text>
            <Text style={s.sectionText}>{invoice.paymentInstructions}</Text>
          </View>
        )}
        {invoice.terms && (
          <View style={s.section}>
            <Text style={s.label}>TERMS AND CONDITIONS</Text>
            <Text style={[s.sectionText, s.small]}>{invoice.terms}</Text>
          </View>
        )}
        <View style={s.section} wrap={false}>
          <Text style={[s.small, s.muted]}>
            Questions about this invoice? Contact {companyName}
            {b?.phone ? ` at ${b.phone}` : ""}
            {b?.email ? `${b?.phone ? " or" : " at"} ${b.email}` : ""}.
          </Text>
        </View>

        {photos.length > 0 &&
          chunk(photos, 2).map((row, r) => (
            // Each row of two photos stays together; the heading travels with the first row.
            <View key={r} wrap={false} style={{ marginTop: r === 0 ? 14 : 12 }}>
              {r === 0 && <Text style={s.label}>PHOTOS</Text>}
              <View style={s.photoRow}>
                {row.map((p, i) => (
                  <View key={i} style={s.photoCard}>
                    <View style={s.photoBox}>
                      {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image has no alt */}
                      <Image src={{ data: p.data, format: p.format }} style={s.photo} />
                    </View>
                    {p.caption && <Text style={s.caption}>{p.caption}</Text>}
                  </View>
                ))}
              </View>
            </View>
          ))}

      </Page>
    </Document>
  );
}
