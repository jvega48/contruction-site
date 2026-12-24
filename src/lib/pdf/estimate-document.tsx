import { Document, Image, Page, Text, View } from "@react-pdf/renderer";
import { company } from "@/lib/nav";
import { logoDataUri } from "./logo-data";
import { styles } from "./styles";

type LineItem = { description: string; quantity: number; unitPrice: number };

export type EstimatePdfData = {
  number: string;
  status: string;
  clientName: string;
  clientCompany: string | null;
  projectName: string | null;
  lineItems: LineItem[];
  laborCost: number;
  materialCost: number;
  equipmentCost: number;
  marginPct: number;
  taxRate: number;
  discount: number;
  total: number;
  notes: string | null;
};

export function EstimateDocument({ estimate }: { estimate: EstimatePdfData }) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View>
            {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image has no alt */}
            <Image src={logoDataUri} style={styles.logo} />
            <Text style={styles.companyName}>JLRR Construction</Text>
            <Text style={styles.muted}>714-659-7600 · info@jlrrconstruction.com</Text>
            <Text style={styles.muted}>{company.license}</Text>
          </View>
          <View>
            <Text style={styles.title}>ESTIMATE</Text>
            <Text style={styles.muted}>{estimate.number}</Text>
            <Text style={styles.badge}>{estimate.status}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.bold}>Prepared For</Text>
          <Text>{estimate.clientName}</Text>
          {estimate.clientCompany && <Text style={styles.muted}>{estimate.clientCompany}</Text>}
          {estimate.projectName && <Text style={styles.muted}>Project: {estimate.projectName}</Text>}
        </View>

        <View style={styles.table}>
          <View style={[styles.tableRow, styles.bold]}>
            <Text>Description</Text>
            <Text>Amount</Text>
          </View>
          {estimate.lineItems.map((item, i) => (
            <View key={i} style={styles.tableRow}>
              <Text>
                {item.description} × {item.quantity}
              </Text>
              <Text>${(item.quantity * item.unitPrice).toLocaleString()}</Text>
            </View>
          ))}
        </View>

        <View style={styles.totalsBox}>
          <View style={styles.totalRow}>
            <Text style={styles.muted}>Labor</Text>
            <Text>${estimate.laborCost.toLocaleString()}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.muted}>Materials</Text>
            <Text>${estimate.materialCost.toLocaleString()}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.muted}>Equipment</Text>
            <Text>${estimate.equipmentCost.toLocaleString()}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.muted}>Margin</Text>
            <Text>{estimate.marginPct}%</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.muted}>Tax Rate</Text>
            <Text>{estimate.taxRate}%</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.muted}>Discount</Text>
            <Text>-${estimate.discount.toLocaleString()}</Text>
          </View>
          <View style={[styles.totalRow, styles.bold]}>
            <Text>Total</Text>
            <Text>${estimate.total.toLocaleString()}</Text>
          </View>
        </View>

        {estimate.notes && (
          <View style={styles.section}>
            <Text style={styles.bold}>Notes</Text>
            <Text style={styles.muted}>{estimate.notes}</Text>
          </View>
        )}
      </Page>
    </Document>
  );
}
