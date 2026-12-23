import { Metadata } from "next";
import Link from "next/link";
import { Download } from "lucide-react";
import { getAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { dateLocale } from "@/lib/admin-i18n/core";
import { getT } from "@/lib/admin-i18n/server";
import { RevenueChart, EmployeeHoursChart, MaterialCostChart } from "./charts";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Reports") };
}

export default async function AdminReportsPage() {
  await getAdminSession();
  const { t, lang } = await getT();

  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1);

  const [payments, invoices, projects, timeEntries, materials] = await Promise.all([
    prisma.payment.findMany({ where: { paidAt: { gte: sixMonthsAgo } } }),
    prisma.invoice.findMany(),
    prisma.project.findMany(),
    prisma.timeEntry.findMany({ where: { clockOut: { not: null } }, include: { user: true } }),
    prisma.material.findMany(),
  ]);

  const monthLabels: string[] = [];
  const revenueByMonth = new Map<string, number>();
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const label = d.toLocaleDateString(dateLocale(lang), { month: "short" });
    monthLabels.push(label);
    revenueByMonth.set(label, 0);
  }
  for (const payment of payments) {
    const label = payment.paidAt.toLocaleDateString(dateLocale(lang), { month: "short" });
    if (revenueByMonth.has(label)) {
      revenueByMonth.set(label, (revenueByMonth.get(label) ?? 0) + Number(payment.amount));
    }
  }
  const revenueData = monthLabels.map((month) => ({ month, revenue: revenueByMonth.get(month) ?? 0 }));

  const hoursByEmployee = new Map<string, number>();
  for (const entry of timeEntries) {
    if (!entry.clockOut) continue;
    const hours = (entry.clockOut.getTime() - entry.clockIn.getTime()) / (1000 * 60 * 60);
    hoursByEmployee.set(entry.user.fullName, (hoursByEmployee.get(entry.user.fullName) ?? 0) + hours);
  }
  const hoursData = [...hoursByEmployee.entries()].map(([name, hours]) => ({ name, hours }));

  const materialData = materials
    .map((m) => ({ name: m.name, value: m.quantity * Number(m.unitCost) }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);

  const totalRevenue = payments.reduce((sum, p) => sum + Number(p.amount), 0);
  const outstanding = invoices.reduce((sum, inv) => sum + Number(inv.total) - Number(inv.amountPaid), 0);
  const completedProjects = projects.filter((p) => p.status === "COMPLETED").length;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{t("Reports")}</h1>
          <p className="text-muted-foreground">{t("Revenue, labor, and material insights.")}</p>
        </div>
        <Link
          href="/admin/reports/export"
          className="flex items-center gap-1.5 text-sm text-secondary hover:underline"
        >
          <Download className="h-4 w-4" />
          {t("Export invoices CSV")}
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">{t("Revenue (6mo)")}</p>
            <p className="text-2xl font-bold">${totalRevenue.toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">{t("Outstanding")}</p>
            <p className="text-2xl font-bold">${outstanding.toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">{t("Completed Projects")}</p>
            <p className="text-2xl font-bold">{completedProjects}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t("Revenue Trend")}</CardTitle>
        </CardHeader>
        <CardContent>
          <RevenueChart data={revenueData} />
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t("Employee Hours")}</CardTitle>
          </CardHeader>
          <CardContent>
            {hoursData.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t("No completed time entries yet.")}</p>
            ) : (
              <EmployeeHoursChart data={hoursData} />
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t("Material Inventory Value")}</CardTitle>
          </CardHeader>
          <CardContent>
            {materialData.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t("No materials tracked yet.")}</p>
            ) : (
              <MaterialCostChart data={materialData} />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
