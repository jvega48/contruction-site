import { StyleSheet } from "@react-pdf/renderer";

export const styles = StyleSheet.create({
  page: { padding: 40, fontSize: 10, fontFamily: "Helvetica", color: "#0F172A" },
  header: { flexDirection: "row", justifyContent: "space-between", marginBottom: 24 },
  logo: { width: 64, height: 57, objectFit: "contain", marginBottom: 6 },
  companyName: { fontSize: 14, fontFamily: "Helvetica-Bold" },
  muted: { color: "#64748B" },
  title: { fontSize: 20, fontFamily: "Helvetica-Bold", marginBottom: 4 },
  section: { marginBottom: 20 },
  row: { flexDirection: "row", justifyContent: "space-between", marginBottom: 4 },
  table: { marginTop: 8, borderTop: "1 solid #E2E8F0" },
  tableRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
    borderBottom: "1 solid #E2E8F0",
  },
  totalsBox: { marginTop: 16, alignSelf: "flex-end", width: 220 },
  totalRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 3 },
  bold: { fontFamily: "Helvetica-Bold" },
  badge: {
    fontSize: 9,
    color: "#F97316",
    fontFamily: "Helvetica-Bold",
  },
});
