import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await requireApiSession();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [invoices, projects, payments] = await Promise.all([
    prisma.invoice.findMany(),
    prisma.project.findMany(),
    prisma.payment.findMany(),
  ]);

  const totalRevenue = payments.reduce((sum, p) => sum + Number(p.amount), 0);
  const outstanding = invoices.reduce((sum, inv) => sum + Number(inv.total) - Number(inv.amountPaid), 0);
  const activeProjects = projects.filter((p) => ["PLANNING", "ACTIVE", "DELAYED"].includes(p.status)).length;
  const completedProjects = projects.filter((p) => p.status === "COMPLETED").length;

  return NextResponse.json({
    data: { totalRevenue, outstanding, activeProjects, completedProjects },
  });
}
