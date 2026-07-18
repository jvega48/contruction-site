import { Document, Page, Text, View } from "@react-pdf/renderer";
import { styles } from "./styles";

type LineItem = { description: string; quantity: number; unitPrice: number };

export type InvoicePdfData = {
  number: string;
  status: string;
  type: string;
  clientName: string;
  clientCompany: string | null;
  projectName: string | null;
  lineItems: LineItem[];
  subtotal: number;
  taxAmount: number;
  discount: number;
  total: number;
  amountPaid: number;
  dueDate: string | null;
  notes: string | null;
};

export function InvoiceDocument({ invoice }: { invoice: InvoicePdfData }) {
  const amountDue = invoice.total - invoice.amountPaid;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View>
            <View style={styles.logoBox}>
              <Text style={styles.logoText}>U</Text>
            </View>
            <Text style={styles.companyName}>Ubices Construction</Text>
            <Text style={styles.muted}>Building Excellence. Delivering Quality.</Text>
          </View>
          <View>
            <Text style={styles.title}>INVOICE</Text>
            <Text style={styles.muted}>{invoice.number}</Text>
            <Text style={styles.badge}>{invoice.status}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.bold}>Bill To</Text>
          <Text>{invoice.clientName}</Text>
          {invoice.clientCompany && <Text style={styles.muted}>{invoice.clientCompany}</Text>}
          {invoice.projectName && <Text style={styles.muted}>Project: {invoice.projectName}</Text>}
          {invoice.dueDate && <Text style={styles.muted}>Due: {invoice.dueDate}</Text>}
        </View>

        <View style={styles.table}>
          <View style={[styles.tableRow, styles.bold]}>
            <Text>Description</Text>
            <Text>Amount</Text>
          </View>
          {invoice.lineItems.map((item, i) => (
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
            <Text style={styles.muted}>Subtotal</Text>
            <Text>${invoice.subtotal.toLocaleString()}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.muted}>Tax</Text>
            <Text>${invoice.taxAmount.toLocaleString()}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.muted}>Discount</Text>
            <Text>-${invoice.discount.toLocaleString()}</Text>
          </View>
          <View style={[styles.totalRow, styles.bold]}>
            <Text>Total</Text>
            <Text>${invoice.total.toLocaleString()}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.muted}>Paid</Text>
            <Text>${invoice.amountPaid.toLocaleString()}</Text>
          </View>
          <View style={[styles.totalRow, styles.bold]}>
            <Text>Amount Due</Text>
            <Text>${amountDue.toLocaleString()}</Text>
          </View>
        </View>

        {invoice.notes && (
          <View style={styles.section}>
            <Text style={styles.bold}>Notes</Text>
            <Text style={styles.muted}>{invoice.notes}</Text>
          </View>
        )}
      </Page>
    </Document>
  );
}
