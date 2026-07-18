import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

function csvEscape(value: string) {
  return `"${value.replace(/"/g, '""')}"`;
}

export async function GET() {
  await getAdminSession();

  const invoices = await prisma.invoice.findMany({
    include: { client: true },
    orderBy: { createdAt: "desc" },
  });

  const header = ["Number", "Client", "Status", "Subtotal", "Tax", "Discount", "Total", "Paid", "Due Date"];
  const rows = invoices.map((invoice) => [
    invoice.number,
    invoice.client.contactName,
    invoice.status,
    Number(invoice.subtotal).toFixed(2),
    Number(invoice.taxAmount).toFixed(2),
    Number(invoice.discount).toFixed(2),
    Number(invoice.total).toFixed(2),
    Number(invoice.amountPaid).toFixed(2),
    invoice.dueDate?.toISOString().split("T")[0] ?? "",
  ]);

  const csv = [header, ...rows].map((row) => row.map((cell) => csvEscape(String(cell))).join(",")).join("\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": "attachment; filename=invoices.csv",
    },
  });
}
