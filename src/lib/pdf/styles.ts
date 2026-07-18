import { StyleSheet } from "@react-pdf/renderer";

export const styles = StyleSheet.create({
  page: { padding: 40, fontSize: 10, fontFamily: "Helvetica", color: "#0F172A" },
  header: { flexDirection: "row", justifyContent: "space-between", marginBottom: 24 },
  logoBox: {
    width: 36,
    height: 36,
    backgroundColor: "#0F172A",
    color: "#FFFFFF",
    textAlign: "center",
    justifyContent: "center",
    borderRadius: 6,
    marginBottom: 6,
  },
  logoText: { color: "#FFFFFF", fontSize: 18, textAlign: "center", fontFamily: "Helvetica-Bold" },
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
